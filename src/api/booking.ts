import express from "express";
import {
  createBooking,
  getBookingById,
  getUserBookings,
} from "../application/booking";
import isAuthenticated from "./middleware/authentication-middleware";

const bookingRouter = express.Router();

bookingRouter
  .route("/")
  .post(isAuthenticated, createBooking)
  .get(isAuthenticated, getUserBookings);

bookingRouter
  .route("/:id")
  .get(isAuthenticated, getBookingById);

export default bookingRouter;