import express from "express";
import { getAdminStats, getAllBookings } from "../application/admin";
import isAuthenticated from "./middleware/authentication-middleware";

const adminRouter = express.Router();

// All admin routes require authentication
adminRouter.use(isAuthenticated);

// @route   GET /api/admin/stats
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
adminRouter.get("/stats", getAdminStats);

// @route   GET /api/admin/bookings
// @desc    Get all bookings
// @access  Private (Admin only)
adminRouter.get("/bookings", getAllBookings);

export default adminRouter;