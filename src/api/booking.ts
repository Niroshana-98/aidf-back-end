import express from "express";
import {
  createBooking,
  getBookingById,
  getUserBookings,
  checkRoomAvailability,
} from "../application/booking";
import isAuthenticated from "./middleware/authentication-middleware";

const bookingRouter = express.Router();

bookingRouter
  .route("/")
  .post(isAuthenticated, createBooking)
  .get(isAuthenticated, getUserBookings);

bookingRouter
  .route("/availability")
  .get(checkRoomAvailability);

bookingRouter
  .route("/:id")
  .get(isAuthenticated, getBookingById);

export default bookingRouter;