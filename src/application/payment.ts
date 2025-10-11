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
  const sig = req.headers["stripe-signature"];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !endpointSecret) {
    return res.status(400).send("Webhook signature or secret missing");
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err: any) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      await fulfillCheckout((event.data.object as any).id);
    }

    res.status(200).send();
  } catch (error) {
    console.error("Webhook processing error:", error);
    res.status(500).send("Webhook processing failed");
  }
};

async function fulfillCheckout(sessionId: string) {
  try {
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items"],
    });

    const booking = await Booking.findById(checkoutSession.metadata?.bookingId).populate("hotelId");
    if (!booking) {
      throw new Error("Booking not found");
    }

    // Idempotent: only update if still PENDING
    if (booking.paymentStatus !== "PENDING") {
      console.log(`Booking ${booking._id} already processed`);
      return;
    }

    if (checkoutSession.payment_status === "paid") {
      await Booking.findByIdAndUpdate(booking._id, { paymentStatus: "PAID" });
      console.log(`Booking ${booking._id} marked as PAID`);

      // Send confirmation email via webhook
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
        console.log(`✅ Confirmation email sent for booking ${booking._id}`);
      } catch (emailError) {
        console.error("Failed to send confirmation email:", emailError);
        // Don't fail the webhook if email fails
      }
    }
  } catch (error) {
    console.error("Error fulfilling checkout:", error);
    throw error;
  }
}