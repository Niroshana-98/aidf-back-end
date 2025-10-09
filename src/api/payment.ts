import express from "express";
import {
  createCheckoutSession,
  retrieveSessionStatus,
  handleWebhook,
} from "../application/payment";
import isAuthenticated from "./middleware/authentication-middleware";
import bodyParser from "body-parser";

const paymentRouter = express.Router();

// ✅ Webhook route — must use raw body
paymentRouter.post(
  "/webhook",
  bodyParser.raw({ type: "application/json" }),
  handleWebhook
);

// Authenticated routes
paymentRouter.post(
  "/create-checkout-session",
  isAuthenticated,
  createCheckoutSession
);

paymentRouter.get(
  "/session-status",
  isAuthenticated,
  retrieveSessionStatus
);

export default paymentRouter;
