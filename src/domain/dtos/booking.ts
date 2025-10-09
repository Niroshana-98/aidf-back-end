import { z } from "zod";

export const CreateBookingDTO = z.object({
  hotelId: z.string().min(1),
  checkIn: z.string().datetime(),
  checkOut: z.string().datetime(),
  guests: z.number().min(1).max(10),
});

export const CreateCheckoutSessionDTO = z.object({
  bookingId: z.string().min(1),
});