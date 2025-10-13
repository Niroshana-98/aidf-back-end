import "dotenv/config";
import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";

import clerkRouter from "./api/clerk";
import hotelsRouter from "./api/hotel";
import connectDB from "./infrastructure/db";
import reviewRouter from "./api/review";
import locationsRouter from "./api/location";
import bookingRouter from "./api/booking";
import paymentRouter from "./api/payment";
import { handleWebhook } from "./application/payment";
import adminRouter from "./api/admin";
import userRouter from "./api/user"
import globalErrorHandlingMiddleware from "./api/middleware/global-error-handling-middleware";

const app = express();

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  (req, res, next) => {
    console.log("📥 Stripe webhook called");
    next();
  },
  handleWebhook
);

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}));

app.use((req, res, next) => {
  if (req.path === '/api/payments/webhook') return next();
  express.json()(req, res, next);
});

app.use((req, res, next) => {
  if (req.path === '/api/payments/webhook') return next();
  clerkMiddleware()(req, res, next);
});

app.use("/api/clerk", clerkRouter);
app.use("/api/user", userRouter)
app.use("/api/hotels", hotelsRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/locations", locationsRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/admin", adminRouter);

app.use(globalErrorHandlingMiddleware);

const startServer = async () => {
  try {
    console.log("Connecting to database...");
    await connectDB();
    console.log("Database connected successfully!");

    const PORT = process.env.PORT || 8000;
    app.listen(PORT, () => {
      console.log(`Server started successfully`);
      console.log(`Running on: http://localhost:${PORT}`);
      console.log(`Webhook endpoint: /api/payments/webhook`);
      console.log(`Webhook secret set: ${!!process.env.STRIPE_WEBHOOK_SECRET}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
