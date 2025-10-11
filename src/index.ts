import "dotenv/config";

import express from "express";
import cors from "cors";
//import bodyParser from "body-parser";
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

// ⚠️ IMPORTANT: Webhooks need raw body, so add this BEFORE express.json()

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  handleWebhook
);


// Convert HTTP payloads into JS objects
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL, // your frontend
  credentials: true,
}));


app.use(clerkMiddleware());

app.use("/api/clerk", clerkRouter);
app.use("/api/hotels", hotelsRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/locations", locationsRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/admin", adminRouter);

app.use(globalErrorHandlingMiddleware);

connectDB();

const PORT = 8000;
app.listen(PORT, () => {
  console.log("Server is listening on PORT: ", PORT);
});