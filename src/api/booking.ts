import express from "express";
import {
  createBooking,
  getBookingById,
  getUserBookings,
  checkRoomAvailability,
} from "../application/booking";
import { getAllBookings } from "../application/admin";
import isAuthenticated from "./middleware/authentication-middleware";

const bookingRouter = express.Router();

bookingRouter
  .route("/all")
  .get(isAuthenticated, getAllBookings);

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