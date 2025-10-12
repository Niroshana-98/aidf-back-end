import express from "express";
import { getAdminStats, getAllBookings } from "../application/admin";
import isAuthenticated from "./middleware/authentication-middleware";

const adminRouter = express.Router();

adminRouter.use(isAuthenticated);

adminRouter.get("/stats", getAdminStats);

adminRouter.get("/bookings", getAllBookings);

export default adminRouter;