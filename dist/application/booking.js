"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRoomAvailability = exports.getUserBookings = exports.getBookingById = exports.createBooking = void 0;
const express_1 = require("@clerk/express");
const Booking_1 = __importDefault(require("../infrastructure/entities/Booking"));
const Hotel_1 = __importDefault(require("../infrastructure/entities/Hotel"));
const not_found_error_1 = __importDefault(require("../domain/errors/not-found-error"));
const validation_error_1 = __importDefault(require("../domain/errors/validation-error"));
const unauthorized_error_1 = __importDefault(require("../domain/errors/unauthorized-error"));
const booking_1 = require("../domain/dtos/booking");
// Helper function to find available room
async function findAvailableRoom(hotelId, totalRooms, checkIn, checkOut) {
    // Get all PAID bookings for this hotel with overlapping dates
    const overlappingBookings = await Booking_1.default.find({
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
    throw new validation_error_1.default(`All ${totalRooms} rooms are fully booked for these dates. Please try different dates.`);
}
const createBooking = async (req, res, next) => {
    try {
        const { userId } = (0, express_1.getAuth)(req);
        if (!userId) {
            throw new unauthorized_error_1.default("Unauthorized");
        }
        const result = booking_1.CreateBookingDTO.safeParse(req.body);
        if (!result.success) {
            throw new validation_error_1.default(`${result.error.message}`);
        }
        const { hotelId, checkIn, checkOut, guests } = result.data;
        // Verify hotel exists
        const hotel = await Hotel_1.default.findById(hotelId);
        if (!hotel) {
            throw new not_found_error_1.default("Hotel not found");
        }
        // Validate dates
        const checkInDate = new Date(checkIn);
        const checkOutDate = new Date(checkOut);
        if (checkInDate >= checkOutDate) {
            throw new validation_error_1.default("Check-out date must be after check-in date");
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (checkInDate < today) {
            throw new validation_error_1.default("Check-in date cannot be in the past");
        }
        // Validate guests
        if (guests > hotel.maxGuests) {
            throw new validation_error_1.default(`Maximum ${hotel.maxGuests} guests allowed for this hotel`);
        }
        // Find available room
        const roomNumber = await findAvailableRoom(hotelId, hotel.totalRooms, checkInDate, checkOutDate);
        // Calculate total amount
        const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
        const totalAmount = hotel.price * nights;
        // Create booking with PENDING status
        const booking = await Booking_1.default.create({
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
    }
    catch (error) {
        next(error);
    }
};
exports.createBooking = createBooking;
const getBookingById = async (req, res, next) => {
    try {
        const { userId } = (0, express_1.getAuth)(req);
        if (!userId) {
            throw new unauthorized_error_1.default("Unauthorized");
        }
        const { id } = req.params;
        const booking = await Booking_1.default.findById(id).populate("hotelId");
        if (!booking) {
            throw new not_found_error_1.default("Booking not found");
        }
        // Verify booking belongs to user
        if (booking.userId !== userId) {
            throw new unauthorized_error_1.default("Unauthorized to access this booking");
        }
        res.status(200).json(booking);
    }
    catch (error) {
        next(error);
    }
};
exports.getBookingById = getBookingById;
const getUserBookings = async (req, res, next) => {
    try {
        const { userId } = (0, express_1.getAuth)(req);
        if (!userId) {
            throw new unauthorized_error_1.default("Unauthorized");
        }
        const bookings = await Booking_1.default.find({ userId })
            .populate("hotelId")
            .sort({ createdAt: -1 });
        res.status(200).json(bookings);
    }
    catch (error) {
        next(error);
    }
};
exports.getUserBookings = getUserBookings;
// New endpoint: Check room availability
const checkRoomAvailability = async (req, res, next) => {
    try {
        const { hotelId, checkIn, checkOut } = req.query;
        if (!hotelId || !checkIn || !checkOut) {
            throw new validation_error_1.default("hotelId, checkIn, and checkOut are required");
        }
        const hotel = await Hotel_1.default.findById(hotelId);
        if (!hotel) {
            throw new not_found_error_1.default("Hotel not found");
        }
        const checkInDate = new Date(checkIn);
        const checkOutDate = new Date(checkOut);
        // Get overlapping bookings
        const overlappingBookings = await Booking_1.default.find({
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
    }
    catch (error) {
        next(error);
    }
};
exports.checkRoomAvailability = checkRoomAvailability;
//# sourceMappingURL=booking.js.map