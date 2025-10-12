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
import globalErrorHandlingMiddleware from "./api/middleware/global-error-handling-middleware";

const app = express();

// ========================================
// ⚠️ CRITICAL: WEBHOOK MUST BE FIRST
// ========================================
// Stripe webhook NEEDS raw body for signature verification
// This route MUST come BEFORE any body parsing middleware
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  handleWebhook
);

// ========================================
// NOW add all other middleware
// ========================================

// CORS - Allow requests from frontend
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
}));

// JSON body parser for ALL routes EXCEPT webhook (already handled above)
app.use((req, res, next) => {
  if (req.path === '/api/payments/webhook') {
    // Skip JSON parsing for webhook - already has raw body
    return next();
  }
  express.json()(req, res, next);
});

// Clerk authentication (skip for webhook)
app.use((req, res, next) => {
  if (req.path === '/api/payments/webhook') {
    // Webhooks don't need Clerk auth
    return next();
  }
  clerkMiddleware()(req, res, next);
});

// ========================================
// API Routes
// ========================================
app.use("/api/clerk", clerkRouter);
app.use("/api/hotels", hotelsRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/locations", locationsRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/admin", adminRouter);

// Global error handler (must be last)
app.use(globalErrorHandlingMiddleware);

// ========================================
// Start Server
// ========================================
const startServer = async () => {
  try {
    await connectDB();
    console.log("✅ Database connected");
    
    const PORT = process.env.PORT || 8000;
    app.listen(PORT, () => {
      console.log(`✅ Server listening on PORT: ${PORT}`);
      console.log(`🔔 Webhook endpoint: http://localhost:${PORT}/api/payments/webhook`);
      console.log(`🔐 Webhook secret configured: ${!!process.env.STRIPE_WEBHOOK_SECRET}`);
      console.log(`📌 Make sure webhook uses RAW body parser!`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();