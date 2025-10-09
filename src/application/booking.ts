import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import Booking from "../infrastructure/entities/Booking";
import Hotel from "../infrastructure/entities/Hotel";
import NotFoundError from "../domain/errors/not-found-error";
import ValidationError from "../domain/errors/validation-error";
import UnauthorizedError from "../domain/errors/unauthorized-error";
import { CreateBookingDTO } from "../domain/dtos/booking";

// Helper function to find available room
async function findAvailableRoom(
  hotelId: string,
  totalRooms: number,
  checkIn: Date,
  checkOut: Date
): Promise<number> {
  // Get all PAID bookings for this hotel with overlapping dates
  const overlappingBookings = await Booking.find({
    hotelId,
    paymentStatus: "PAID", // Only consider confirmed bookings
    $or: [
      // Check if dates overlap
      { checkIn: { $lte: checkOut }, checkOut: { $gte: checkIn } }
    ]
  });

  // Extract booked room numbers
  const bookedRooms = overlappingBookings.map(b => b.roomNumber);
  
  // Generate room numbers based on totalRooms (101, 102, 103, etc.)
  const startRoomNumber = 101;
  const endRoomNumber = 100 + totalRooms;
  
  // Find first available room
  for (let room = startRoomNumber; room <= endRoomNumber; room++) {
    if (!bookedRooms.includes(room)) {
      return room;
    }
  }
  
  // If all rooms are booked
  throw new ValidationError(
    `All ${totalRooms} rooms are fully booked for these dates. Please try different dates.`
  );
}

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

    const { hotelId, checkIn, checkOut, guests } = result.data;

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

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkInDate < today) {
      throw new ValidationError("Check-in date cannot be in the past");
    }

    // Validate guests
    if (guests > hotel.maxGuests) {
      throw new ValidationError(
        `Maximum ${hotel.maxGuests} guests allowed for this hotel`
      );
    }

    // Find available room
    const roomNumber = await findAvailableRoom(
      hotelId,
      hotel.totalRooms,
      checkInDate,
      checkOutDate
    );

    // Calculate total amount
    const nights = Math.ceil(
      (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const totalAmount = hotel.price * nights;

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

    const bookings = await Booking.find({ userId })
      .populate("hotelId")
      .sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
};

// New endpoint: Check room availability
export const checkRoomAvailability = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { hotelId, checkIn, checkOut } = req.query;

    if (!hotelId || !checkIn || !checkOut) {
      throw new ValidationError("hotelId, checkIn, and checkOut are required");
    }

    const hotel = await Hotel.findById(hotelId as string);
    if (!hotel) {
      throw new NotFoundError("Hotel not found");
    }

    const checkInDate = new Date(checkIn as string);
    const checkOutDate = new Date(checkOut as string);

    // Get overlapping bookings
    const overlappingBookings = await Booking.find({
      hotelId,
      paymentStatus: "PAID",
      $or: [
        { checkIn: { $lte: checkOutDate }, checkOut: { $gte: checkInDate } }
      ]
    });

    const bookedRooms = overlappingBookings.map(b => b.roomNumber);
    const availableRooms = hotel.totalRooms - bookedRooms.length;

    res.status(200).json({
      totalRooms: hotel.totalRooms,
      bookedRooms: bookedRooms.length,
      availableRooms,
      isAvailable: availableRooms > 0,
    });
  } catch (error) {
    next(error);
  }
};