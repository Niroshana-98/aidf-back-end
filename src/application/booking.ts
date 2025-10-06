import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import Booking from "../infrastructure/entities/Booking";
import Hotel from "../infrastructure/entities/Hotel";
import NotFoundError from "../domain/errors/not-found-error";
import ValidationError from "../domain/errors/validation-error";
import UnauthorizedError from "../domain/errors/unauthorized-error";
import { CreateBookingDTO } from "../domain/dtos/booking";

export const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const result = CreateBookingDTO.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError(`${result.error.message}`);
    }

    const { hotelId, checkIn, checkOut, guests, roomNumber } = result.data;

    // Verify hotel exists
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      throw new NotFoundError("Hotel not found");
    }

    // Validate dates
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    
    if (checkInDate >= checkOutDate) {
      throw new ValidationError("Check-out date must be after check-in date");
    }

    if (checkInDate < new Date()) {
      throw new ValidationError("Check-in date cannot be in the past");
    }

    // Calculate total amount
    const nights = Math.ceil(
      (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const subtotal = hotel.price * nights;
    const serviceFee = Math.round(subtotal * 0.1);
    const totalAmount = subtotal + serviceFee;

    // Create booking with PENDING status
    const booking = await Booking.create({
      userId,
      hotelId,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      roomNumber,
      guest: guests,
      totalAmount,
      paymentStatus: "PENDING",
      paymentMethod: "CARD",
    });

    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
};

export const getBookingById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const { id } = req.params;
    const booking = await Booking.findById(id).populate("hotelId");

    if (!booking) {
      throw new NotFoundError("Booking not found");
    }

    // Verify booking belongs to user
    if (booking.userId !== userId) {
      throw new UnauthorizedError("Unauthorized to access this booking");
    }

    res.status(200).json(booking);
  } catch (error) {
    next(error);
  }
};

export const getUserBookings = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    const bookings = await Booking.find({ userId }).populate("hotelId").sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
};