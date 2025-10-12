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
    if (!userId) throw new UnauthorizedError("Unauthorized");

    const result = CreateCheckoutSessionDTO.safeParse(req.body);
    if (!result.success) throw new ValidationError(`${result.error.message}`);

    const { bookingId } = result.data;
    const booking = await Booking.findById(bookingId).populate("hotelId");

    if (!booking) throw new NotFoundError("Booking not found");
    if (booking.userId !== userId) throw new UnauthorizedError("Unauthorized to access this booking");
    if (booking.paymentStatus === "PAID") throw new ValidationError("Booking is already paid");

    const hotel = booking.hotelId as any;
    if (!hotel.stripePriceId) throw new ValidationError("Hotel does not have a Stripe price configured");

    const checkIn = new Date(booking.checkIn);
    const checkOut = new Date(booking.checkOut);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded",
      line_items: [{ price: hotel.stripePriceId, quantity: nights }],
      mode: "payment",
      return_url: `${FRONTEND_URL}/booking/complete?session_id={CHECKOUT_SESSION_ID}`,
      metadata: { bookingId: booking._id.toString(), userId },
      phone_number_collection: {
        enabled: true,
      },
    });

    await Booking.findByIdAndUpdate(bookingId, { stripeSessionId: session.id });

    console.log(`✅ Checkout session created for booking ${bookingId}`);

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
    if (!userId) throw new UnauthorizedError("Unauthorized");

    const { session_id } = req.query;
    if (!session_id || typeof session_id !== "string") throw new ValidationError("Session ID is required");

    const session = await stripe.checkout.sessions.retrieve(session_id);
    const booking = await Booking.findById(session.metadata?.bookingId).populate("hotelId");

    if (!booking) throw new NotFoundError("Booking not found");
    if (booking.userId !== userId) throw new UnauthorizedError("Unauthorized to access this booking");

    // FIX: Update customer details regardless of payment status
    // This handles cases where webhook marked as PAID but didn't save customer details
    if (session.payment_status === "paid") {
      const updateData: any = {};
      let needsUpdate = false;

      // Always update payment status if not already PAID
      if (booking.paymentStatus !== "PAID") {
        updateData.paymentStatus = "PAID";
        needsUpdate = true;
      }

      // Update customer details if they exist in Stripe and not in database
      if (session.customer_details?.phone && !booking.customerPhone) {
        updateData.customerPhone = session.customer_details.phone;
        needsUpdate = true;
      }
      if (session.customer_details?.email && !booking.customerEmail) {
        updateData.customerEmail = session.customer_details.email;
        needsUpdate = true;
      }
      if (session.customer_details?.name && !booking.customerName) {
        updateData.customerName = session.customer_details.name;
        needsUpdate = true;
      }

      // Only update if there's something to update
      if (needsUpdate) {
        console.log("🔄 Updating booking with customer details:", updateData);
        
        const updatedBooking = await Booking.findByIdAndUpdate(
          booking._id,
          updateData,
          { new: true }
        );

        // Update local booking object
        if (updatedBooking) {
          booking.paymentStatus = updatedBooking.paymentStatus;
          booking.customerPhone = updatedBooking.customerPhone;
          booking.customerEmail = updatedBooking.customerEmail;
          booking.customerName = updatedBooking.customerName;
        }

        console.log(`✅ Booking ${booking._id} updated`);
        console.log(`👤 Customer: ${session.customer_details?.name || "N/A"}`);
        console.log(`📧 Email: ${session.customer_details?.email || "N/A"}`);
        console.log(`📞 Phone: ${session.customer_details?.phone || "N/A"}`);
      }

      // Send confirmation email only if this is first time marking as PAID
      if (updateData.paymentStatus === "PAID") {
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
          console.log(`📧 Confirmation email sent for booking ${booking._id}`);
        } catch (emailError: any) {
          console.error(`⚠️ Email error:`, emailError.message);
        }
      }
    }

    res.status(200).json({
      status: session.status,
      customer_email: session.customer_details?.email,
      customer_phone: session.customer_details?.phone,
      customer_name: session.customer_details?.name,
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
  console.log("🔔 Webhook received");

  const sig = req.headers["stripe-signature"];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig) return res.status(400).send("Webhook Error: Missing signature");
  if (!endpointSecret) return res.status(500).send("Webhook Error: Server misconfiguration");

  let event: Stripe.Event;
  try {
    if (!Buffer.isBuffer(req.body)) return res.status(400).send("Webhook Error: Body must be raw buffer");

    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    console.log(`✅ Signature verified: ${event.type}`);
  } catch (err: any) {
    console.error(`❌ Signature verification failed: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      console.log(`💳 Payment event received for session ${session.id}`);

      fulfillCheckout(session.id).catch((err) => {
        console.error(`❌ Fulfillment failed for session ${session.id}: ${err.message}`);
      });
    } else {
      console.log(`ℹ️ Unhandled event type: ${event.type}`);
    }

    res.status(200).json({ received: true });
  } catch (error: any) {
    console.error(`❌ Webhook processing error: ${error.message}`);
    res.status(200).json({ received: true, error: "Processing failed but acknowledged" });
  }
};

async function fulfillCheckout(sessionId: string) {
  console.log(`🔄 Starting fulfillment for session ${sessionId}`);
  try {
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["line_items"] });
    const bookingId = checkoutSession.metadata?.bookingId;
    if (!bookingId) throw new Error("No bookingId in session metadata");

    const booking = await Booking.findById(bookingId).populate("hotelId");
    if (!booking) throw new Error(`Booking not found: ${bookingId}`);
    
    // Check if already processed
    if (booking.paymentStatus !== "PENDING") {
      console.log(`ℹ️ Booking ${bookingId} already processed (${booking.paymentStatus})`);
      return;
    }

    if (checkoutSession.payment_status === "paid") {
      // Prepare update data with customer details
      const updateData: any = {
        paymentStatus: "PAID",
      };

      if (checkoutSession.customer_details?.phone) {
        updateData.customerPhone = checkoutSession.customer_details.phone;
      }
      if (checkoutSession.customer_details?.email) {
        updateData.customerEmail = checkoutSession.customer_details.email;
      }
      if (checkoutSession.customer_details?.name) {
        updateData.customerName = checkoutSession.customer_details.name;
      }

      console.log("💾 Saving customer details:", updateData);

      await Booking.findByIdAndUpdate(booking._id, updateData);

      console.log(`✅ Booking ${booking._id} marked as PAID`);
      console.log(`👤 Customer: ${checkoutSession.customer_details?.name || "N/A"}`);
      console.log(`📧 Email: ${checkoutSession.customer_details?.email || "N/A"}`);
      console.log(`📞 Phone: ${checkoutSession.customer_details?.phone || "N/A"}`);

      try {
        const hotel = booking.hotelId as any;
        await sendBookingConfirmationEmail({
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
        });
        console.log(`📧 Confirmation email sent for booking ${booking._id}`);
      } catch (emailError: any) {
        console.error(`⚠️ Email error:`, emailError.message);
      }
    }
    console.log(`✅ Fulfillment completed for session ${sessionId}`);
  } catch (error: any) {
    console.error(`❌ Fulfillment error for session ${sessionId}: ${error.message}`);
  }
}