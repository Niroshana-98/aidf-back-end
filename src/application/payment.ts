import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { stripe } from "../infrastructure/stripe";
import Booking from "../infrastructure/entities/Booking";
import Hotel from "../infrastructure/entities/Hotel";
import NotFoundError from "../domain/errors/not-found-error";
import ValidationError from "../domain/errors/validation-error";
import UnauthorizedError from "../domain/errors/unauthorized-error";
import { CreateCheckoutSessionDTO } from "../domain/dtos/booking";
import { sendBookingConfirmationEmail } from "../infrastructure/email";
import Stripe from "stripe";

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

export const createCheckoutSession = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const result = CreateCheckoutSessionDTO.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError(`${result.error.message}`);
    }

    const { bookingId } = result.data;

    // Get booking
    const booking = await Booking.findById(bookingId).populate("hotelId");
    if (!booking) {
      throw new NotFoundError("Booking not found");
    }

    // Verify booking belongs to user
    if (booking.userId !== userId) {
      throw new UnauthorizedError("Unauthorized to access this booking");
    }

    // Check if already paid
    if (booking.paymentStatus === "PAID") {
      throw new ValidationError("Booking is already paid");
    }

    const hotel = booking.hotelId as any;

    // Verify hotel has Stripe price
    if (!hotel.stripePriceId) {
      throw new ValidationError("Hotel does not have a Stripe price configured");
    }

    // Calculate nights
    const checkIn = new Date(booking.checkIn);
    const checkOut = new Date(booking.checkOut);
    const nights = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Create Checkout Session
    const session = await stripe.checkout.sessions.create({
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
      },
    });

    // Store session ID in booking
    await Booking.findByIdAndUpdate(bookingId, {
      stripeSessionId: session.id,
    });

    res.status(200).json({ clientSecret: session.client_secret });
  } catch (error) {
    next(error);
  }
};

export const retrieveSessionStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const { session_id } = req.query;
    if (!session_id || typeof session_id !== "string") {
      throw new ValidationError("Session ID is required");
    }

    const session = await stripe.checkout.sessions.retrieve(session_id);
    
    const booking = await Booking.findById(session.metadata?.bookingId).populate("hotelId");
    if (!booking) {
      throw new NotFoundError("Booking not found");
    }

    // Verify booking belongs to user
    if (booking.userId !== userId) {
      throw new UnauthorizedError("Unauthorized to access this booking");
    }

    // Update booking status if payment succeeded (idempotent)
    if (session.payment_status === "paid" && booking.paymentStatus !== "PAID") {
      await Booking.findByIdAndUpdate(booking._id, { paymentStatus: "PAID" });
      booking.paymentStatus = "PAID";

      // Send confirmation email
      try {
        const hotel = booking.hotelId as any;
        await sendBookingConfirmationEmail({
          customerEmail: session.customer_details?.email || "",
          customerName: session.customer_details?.name || "Guest",
          hotelName: hotel.name,
          hotelLocation: hotel.location || "N/A",
          checkIn: new Date(booking.checkIn),
          checkOut: new Date(booking.checkOut),
          roomNumber: booking.roomNumber.toString(),
          guests: booking.guest,
          totalAmount: booking.totalAmount,
          bookingId: booking._id.toString(),
        });
      } catch (emailError) {
        console.error("Failed to send confirmation email:", emailError);
        // Don't fail the request if email fails
      }
    }

    res.status(200).json({
      status: session.status,
      customer_email: session.customer_details?.email,
      paymentStatus: booking.paymentStatus,
      booking,
      hotel: booking.hotelId,
    });
  } catch (error) {
    next(error);
  }
};

export const handleWebhook = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const startTime = Date.now();
  console.log("\n🔔 ========== WEBHOOK RECEIVED ==========");
  console.log("⏰ Time:", new Date().toISOString());
  
  const sig = req.headers["stripe-signature"];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  // Log request details
  console.log("📋 Request Details:");
  console.log("  - Has Signature:", !!sig);
  console.log("  - Has Secret:", !!endpointSecret);
  console.log("  - Body Type:", typeof req.body);
  console.log("  - Body is Buffer:", Buffer.isBuffer(req.body));
  console.log("  - Content-Type:", req.headers["content-type"]);
  console.log("  - User-Agent:", req.headers["user-agent"]);
  console.log("  - Host:", req.headers["host"]);

  // Validate prerequisites
  if (!sig) {
    console.error("❌ ERROR: Missing stripe-signature header");
    return res.status(400).send("Webhook Error: Missing signature");
  }

  if (!endpointSecret) {
    console.error("❌ ERROR: STRIPE_WEBHOOK_SECRET not configured");
    return res.status(500).send("Webhook Error: Server misconfiguration");
  }

  // Verify signature
  let event: Stripe.Event;
  try {
    console.log("🔐 Verifying webhook signature...");
    
    // CRITICAL: req.body MUST be raw Buffer for signature verification
    if (!Buffer.isBuffer(req.body)) {
      console.error("❌ Body is not a Buffer! Type:", typeof req.body);
      return res.status(400).send("Webhook Error: Body must be raw buffer");
    }
    
    console.log("  - Body is Buffer: ✅");
    console.log("  - Buffer length:", req.body.length);
    console.log("  - Signature header:", sig);
    console.log("  - Secret starts with:", endpointSecret.substring(0, 10) + "...");
    
    // For Render hosting: use the raw buffer directly
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      endpointSecret
    );
    console.log("✅ Signature verified successfully");
  } catch (err: any) {
    console.error("❌ SIGNATURE VERIFICATION FAILED");
    console.error("  - Error Type:", err.type);
    console.error("  - Error Message:", err.message);
    console.error("  - Hint: Make sure you're using the correct webhook secret for this environment");
    console.error("  - Render hosting: Use the webhook secret from Stripe dashboard endpoint");
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Log event details
  console.log("📦 Event Details:");
  console.log("  - Event ID:", event.id);
  console.log("  - Event Type:", event.type);
  console.log("  - Created:", new Date(event.created * 1000).toISOString());

  // Process specific event types
  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      
      console.log("💳 Payment Session:");
      console.log("  - Session ID:", session.id);
      console.log("  - Payment Status:", session.payment_status);
      console.log("  - Customer Email:", session.customer_details?.email);
      console.log("  - Booking ID:", session.metadata?.bookingId);
      console.log("  - User ID:", session.metadata?.userId);

      // Process in background, don't await
      fulfillCheckout(session.id).catch((err) => {
        console.error("⚠️ Background processing error:", err.message);
      });
      
      console.log("✅ Webhook processing initiated");
    } else {
      console.log("ℹ️ Unhandled event type, skipping:", event.type);
    }

    // Always respond with 200 immediately
    const duration = Date.now() - startTime;
    console.log(`⚡ Response time: ${duration}ms`);
    console.log("✅ Sending 200 OK to Stripe");
    console.log("========================================\n");
    
    return res.status(200).json({ received: true });
    
  } catch (error: any) {
    console.error("❌ WEBHOOK PROCESSING ERROR");
    console.error("  - Error:", error.message);
    console.error("  - Stack:", error.stack);
    
    // Still return 200 to prevent retries for application errors
    return res.status(200).json({ 
      received: true, 
      error: "Processing failed but acknowledged" 
    });
  }
};

async function fulfillCheckout(sessionId: string) {
  const processStart = Date.now();
  console.log("\n🔄 ========== FULFILLING CHECKOUT ==========");
  
  try {
    // Retrieve session
    console.log("🔍 Retrieving session:", sessionId);
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items"],
    });
    console.log("✅ Session retrieved");

    // Extract metadata
    const bookingId = checkoutSession.metadata?.bookingId;
    if (!bookingId) {
      throw new Error("No bookingId in session metadata");
    }

    // Find booking
    console.log("🔍 Finding booking:", bookingId);
    const booking = await Booking.findById(bookingId).populate("hotelId");
    
    if (!booking) {
      throw new Error(`Booking not found: ${bookingId}`);
    }
    
    console.log("✅ Booking found");
    console.log("  - Current Status:", booking.paymentStatus);
    console.log("  - Hotel:", (booking.hotelId as any)?.name);
    console.log("  - Check-in:", booking.checkIn);
    console.log("  - Check-out:", booking.checkOut);

    // Check if already processed (idempotent)
    if (booking.paymentStatus !== "PENDING") {
      console.log(`ℹ️ Booking already processed (${booking.paymentStatus}), skipping`);
      return;
    }

    // Update payment status
    if (checkoutSession.payment_status === "paid") {
      console.log("💰 Payment confirmed, updating booking status...");
      
      await Booking.findByIdAndUpdate(booking._id, { 
        paymentStatus: "PAID" 
      });
      
      console.log("✅ Booking marked as PAID");

      // Send confirmation email
      try {
        console.log("📧 Sending confirmation email...");
        const hotel = booking.hotelId as any;
        
        const emailData = {
          customerEmail: checkoutSession.customer_details?.email || "",
          customerName: checkoutSession.customer_details?.name || "Guest",
          hotelName: hotel.name,
          hotelLocation: hotel.location || "N/A",
          checkIn: new Date(booking.checkIn),
          checkOut: new Date(booking.checkOut),
          roomNumber: booking.roomNumber.toString(),
          guests: booking.guest,
          totalAmount: booking.totalAmount,
          bookingId: booking._id.toString(),
        };

        console.log("  - Recipient:", emailData.customerEmail);
        
        await sendBookingConfirmationEmail(emailData);
        console.log("✅ Confirmation email sent successfully");
        
      } catch (emailError: any) {
        console.error("⚠️ Email sending failed (non-critical)");
        console.error("  - Error:", emailError.message);
        // Don't throw - email failure shouldn't fail webhook
      }
    } else {
      console.log(`⚠️ Payment status is '${checkoutSession.payment_status}', not 'paid'`);
    }

    const duration = Date.now() - processStart;
    console.log(`⚡ Fulfillment completed in ${duration}ms`);
    console.log("==========================================\n");
    
  } catch (error: any) {
    console.error("❌ FULFILLMENT ERROR");
    console.error("  - Session ID:", sessionId);
    console.error("  - Error:", error.message);
    console.error("  - Stack:", error.stack);
    console.log("==========================================\n");
    throw error;
  }
}