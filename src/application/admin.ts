import { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { clerkClient } from "@clerk/express";
import Booking from "../infrastructure/entities/Booking";
import Hotel from "../infrastructure/entities/Hotel";
import UnauthorizedError from "../domain/errors/unauthorized-error";

// Check if user is admin
async function checkAdminRole(userId: string): Promise<boolean> {
  try {
    const user = await clerkClient.users.getUser(userId);
    const role = (user.publicMetadata as { role?: string })?.role;
    return role === "admin";
  } catch (error) {
    console.error("Error checking admin role:", error);
    return false;
  }
}

// Get admin statistics
export const getAdminStats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    // Check if user is admin
    const isAdmin = await checkAdminRole(userId);
    if (!isAdmin) {
      throw new UnauthorizedError("Access denied. Admin privileges required.");
    }

    // Get total bookings count
    const totalBookings = await Booking.countDocuments();

    // Calculate total revenue from PAID bookings only
    const revenueData = await Booking.aggregate([
      {
        $match: {
          paymentStatus: "PAID"
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" }
        }
      }
    ]);

    const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;

    // Get total hotels count
    const totalHotels = await Hotel.countDocuments();

    // Get bookings by status
    const bookingsByStatus = await Booking.aggregate([
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent bookings count (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentBookingsCount = await Booking.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Get PAID bookings count
    const paidBookingsCount = await Booking.countDocuments({
      paymentStatus: "PAID"
    });

    res.status(200).json({
      success: true,
      data: {
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        totalBookings,
        totalHotels,
        paidBookingsCount,
        bookingsByStatus,
        recentBookingsCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all bookings (admin only)
export const getAllBookings = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);
    if (!userId) {
      throw new UnauthorizedError("Unauthorized");
    }

    // Check if user is admin
    const isAdmin = await checkAdminRole(userId);
    if (!isAdmin) {
      throw new UnauthorizedError("Access denied. Admin privileges required.");
    }

    const bookings = await Booking.find()
      .populate("hotelId", "name location city image images")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json(bookings);
  } catch (error) {
    next(error);
  }
};