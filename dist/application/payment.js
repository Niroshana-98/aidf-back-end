"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleWebhook = exports.retrieveSessionStatus = exports.createCheckoutSession = void 0;
const express_1 = require("@clerk/express");
const express_2 = require("@clerk/express");
const stripe_1 = require("../infrastructure/stripe");
const Booking_1 = __importDefault(require("../infrastructure/entities/Booking"));
const not_found_error_1 = __importDefault(require("../domain/errors/not-found-error"));
const validation_error_1 = __importDefault(require("../domain/errors/validation-error"));
const unauthorized_error_1 = __importDefault(require("../domain/errors/unauthorized-error"));
const booking_1 = require("../domain/dtos/booking");
const emailService_1 = require("../application/emailService");
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const createCheckoutSession = async (req, res, next) => {
    try {
        const { userId } = (0, express_1.getAuth)(req);
        if (!userId) {
            throw new unauthorized_error_1.default("Unauthorized");
        }
        // 🔥 GET USER EMAIL FROM CLERK
        console.log("📧 Fetching user email from Clerk for userId:", userId);
        let userEmail;
        let userName;
        try {
            const user = await express_2.clerkClient.users.getUser(userId);
            userEmail = user.emailAddresses.find((email) => email.id === user.primaryEmailAddressId)?.emailAddress;
            userName = user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : undefined;
            console.log("✅ User email fetched:", userEmail);
            console.log("✅ User name fetched:", userName);
        }
        catch (clerkError) {
            console.error("❌ Failed to fetch user from Clerk:", clerkError);
            // Continue without email - will use Stripe's collection
        }
        const result = booking_1.CreateCheckoutSessionDTO.safeParse(req.body);
        if (!result.success) {
            throw new validation_error_1.default(`${result.error.message}`);
        }
        const { bookingId } = result.data;
        // Get booking
        const booking = await Booking_1.default.findById(bookingId).populate("hotelId");
        if (!booking) {
            throw new not_found_error_1.default("Booking not found");
        }
        // Verify booking belongs to user
        if (booking.userId !== userId) {
            throw new unauthorized_error_1.default("Unauthorized to access this booking");
        }
        // Check if already paid
        if (booking.paymentStatus === "PAID") {
            throw new validation_error_1.default("Booking is already paid");
        }
        const hotel = booking.hotelId;
        // Verify hotel has Stripe price
        if (!hotel.stripePriceId) {
            throw new validation_error_1.default("Hotel does not have a Stripe price configured");
        }
        // Calculate nights
        const checkIn = new Date(booking.checkIn);
        const checkOut = new Date(booking.checkOut);
        const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
        // Create Checkout Session with customer email
        const sessionConfig = {
            ui_mode: "embedded",
            line_items: [
                {
                    price: hotel.stripePriceId,
                    quantity: nights,
                },
            ],
            mode: "payment",
            return_url: `${FRONTEND_URL}/booking/complete?session_id={CHECKOUT_SESSION_ID}`,
            metadata: {
                bookingId: booking._id.toString(),
                userId: userId,
                userEmail: userEmail || "", // Store email in metadata as backup
                userName: userName || "",
            },
        };
        // 🔥 ADD CUSTOMER EMAIL IF AVAILABLE
        if (userEmail) {
            sessionConfig.customer_email = userEmail;
            console.log("✅ Adding customer email to Stripe session:", userEmail);
        }
        else {
            console.warn("⚠️ No email available - Stripe will collect it");
        }
        const session = await stripe_1.stripe.checkout.sessions.create(sessionConfig);
        // Store session ID in booking
        await Booking_1.default.findByIdAndUpdate(bookingId, {
            stripeSessionId: session.id,
        });
        res.status(200).json({ clientSecret: session.client_secret });
    }
    catch (error) {
        next(error);
    }
};
exports.createCheckoutSession = createCheckoutSession;
const retrieveSessionStatus = async (req, res, next) => {
    try {
        const { userId } = (0, express_1.getAuth)(req);
        if (!userId) {
            throw new unauthorized_error_1.default("Unauthorized");
        }
        const { session_id } = req.query;
        if (!session_id || typeof session_id !== "string") {
            throw new validation_error_1.default("Session ID is required");
        }
        const session = await stripe_1.stripe.checkout.sessions.retrieve(session_id);
        const booking = await Booking_1.default.findById(session.metadata?.bookingId).populate("hotelId");
        if (!booking) {
            throw new not_found_error_1.default("Booking not found");
        }
        // Verify booking belongs to user
        if (booking.userId !== userId) {
            throw new unauthorized_error_1.default("Unauthorized to access this booking");
        }
        // Update booking status if payment succeeded (idempotent)
        if (session.payment_status === "paid" && booking.paymentStatus !== "PAID") {
            await Booking_1.default.findByIdAndUpdate(booking._id, { paymentStatus: "PAID" });
            booking.paymentStatus = "PAID";
        }
        res.status(200).json({
            status: session.status,
            customer_email: session.customer_details?.email,
            paymentStatus: booking.paymentStatus,
            booking,
            hotel: booking.hotelId,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.retrieveSessionStatus = retrieveSessionStatus;
const handleWebhook = async (req, res, next) => {
    const sig = req.headers["stripe-signature"];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!sig || !endpointSecret) {
        return res.status(400).send("Webhook signature or secret missing");
    }
    let event;
    try {
        event = stripe_1.stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    }
    catch (err) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    try {
        if (event.type === "checkout.session.completed" ||
            event.type === "checkout.session.async_payment_succeeded") {
            await fulfillCheckout(event.data.object.id);
        }
        res.status(200).send();
    }
    catch (error) {
        console.error("Webhook processing error:", error);
        res.status(500).send("Webhook processing failed");
    }
};
exports.handleWebhook = handleWebhook;
async function fulfillCheckout(sessionId) {
    console.log("\n" + "=".repeat(60));
    console.log("🎯 Starting fulfillCheckout for session:", sessionId);
    console.log("=".repeat(60));
    try {
        // Step 1: Retrieve checkout session
        console.log("\n📦 Step 1: Retrieving checkout session...");
        const checkoutSession = await stripe_1.stripe.checkout.sessions.retrieve(sessionId, {
            expand: ["line_items", "customer_details"],
        });
        console.log("✅ Session retrieved");
        console.log("   Payment status:", checkoutSession.payment_status);
        console.log("   Customer email:", checkoutSession.customer_details?.email || "NOT PROVIDED");
        console.log("   Customer name:", checkoutSession.customer_details?.name || "NOT PROVIDED");
        // Step 2: Get booking
        console.log("\n📦 Step 2: Retrieving booking...");
        const bookingId = checkoutSession.metadata?.bookingId;
        console.log("   Booking ID from metadata:", bookingId);
        if (!bookingId) {
            throw new Error("No booking ID in session metadata");
        }
        const booking = await Booking_1.default.findById(bookingId).populate("hotelId");
        if (!booking) {
            throw new Error("Booking not found");
        }
        console.log("✅ Booking found");
        console.log("   Booking ID:", booking._id);
        console.log("   Current payment status:", booking.paymentStatus);
        console.log("   User ID:", booking.userId);
        // Step 3: Check if already processed
        if (booking.paymentStatus !== "PENDING") {
            console.log("⏭️  Booking already processed, skipping");
            return;
        }
        // Step 4: Verify payment
        if (checkoutSession.payment_status !== "paid") {
            console.log("⚠️  Payment not completed, status:", checkoutSession.payment_status);
            return;
        }
        // Step 5: Update booking status
        console.log("\n📦 Step 3: Updating booking status to PAID...");
        await Booking_1.default.findByIdAndUpdate(booking._id, { paymentStatus: "PAID" });
        console.log("✅ Booking marked as PAID");
        // Step 6: Get email from multiple sources
        console.log("\n📦 Step 4: Getting customer email...");
        let customerEmail = checkoutSession.customer_details?.email;
        let customerName = checkoutSession.customer_details?.name;
        // 🔥 FALLBACK: Get from metadata if Stripe didn't collect it
        if (!customerEmail && checkoutSession.metadata?.userEmail) {
            customerEmail = checkoutSession.metadata.userEmail;
            console.log("📧 Using email from metadata:", customerEmail);
        }
        // 🔥 FALLBACK: Get from Clerk if still not available
        if (!customerEmail && checkoutSession.metadata?.userId) {
            try {
                const user = await express_2.clerkClient.users.getUser(checkoutSession.metadata.userId);
                customerEmail = user.emailAddresses.find((email) => email.id === user.primaryEmailAddressId)?.emailAddress;
                customerName = user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : customerName;
                console.log("📧 Fetched email from Clerk:", customerEmail);
            }
            catch (clerkError) {
                console.error("❌ Failed to fetch email from Clerk:", clerkError);
            }
        }
        // Get hotel data
        const hotel = booking.hotelId;
        console.log("   Hotel name:", hotel?.name || "NOT FOUND");
        console.log("   Hotel location:", hotel?.location || "NOT FOUND");
        console.log("   Final customer email:", customerEmail || "NOT AVAILABLE");
        console.log("   Final customer name:", customerName || "NOT AVAILABLE");
        // Step 7: Validate required data
        if (!customerEmail) {
            console.error("❌ CRITICAL: Customer email is missing from all sources!");
            console.error("   Checked: Stripe customer_details, metadata, and Clerk");
            return;
        }
        if (!hotel) {
            console.error("❌ CRITICAL: Hotel data is missing!");
            return;
        }
        // Step 8: Check Brevo configuration
        console.log("\n📦 Step 5: Checking email configuration...");
        console.log("   BREVO_API_KEY exists:", !!process.env.BREVO_API_KEY);
        console.log("   SENDER_EMAIL:", process.env.SENDER_EMAIL || "NOT SET");
        if (!process.env.BREVO_API_KEY) {
            console.error("❌ CRITICAL: BREVO_API_KEY is not configured!");
            return;
        }
        // Step 9: Send email
        console.log("\n📦 Step 6: Sending booking confirmation email...");
        try {
            await (0, emailService_1.sendBookingConfirmationEmail)({
                userEmail: customerEmail,
                userName: customerName || "Guest",
                hotelName: hotel.name,
                hotelLocation: hotel.location,
                hotelImage: hotel.image || "",
                checkIn: new Date(booking.checkIn),
                checkOut: new Date(booking.checkOut),
                roomNumber: booking.roomNumber,
                guests: booking.guest,
                totalAmount: booking.totalAmount,
                bookingId: booking._id.toString(),
            });
            console.log("✅✅✅ Email sent successfully to:", customerEmail);
        }
        catch (emailError) {
            console.error("\n" + "❌".repeat(30));
            console.error("EMAIL SENDING FAILED:");
            console.error("   Error message:", emailError.message);
            console.error("   Error code:", emailError.statusCode || emailError.code);
            if (emailError.response?.body) {
                console.error("   Response:", JSON.stringify(emailError.response.body, null, 2));
            }
            console.error("❌".repeat(30) + "\n");
            // Don't throw - booking succeeded
        }
        console.log("\n" + "=".repeat(60));
        console.log("✅ fulfillCheckout completed successfully");
        console.log("=".repeat(60) + "\n");
    }
    catch (error) {
        console.error("\n" + "=".repeat(60));
        console.error("❌ ERROR in fulfillCheckout");
        console.error("=".repeat(60));
        console.error("Error:", error.message);
        console.error("Stack:", error.stack);
        throw error;
    }
}
//# sourceMappingURL=payment.js.map