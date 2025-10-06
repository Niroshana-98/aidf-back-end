import express from "express";
import {
  createCheckoutSession,
  retrieveSessionStatus,
  handleWebhook,
} from "../application/payment";
import isAuthenticated from "./middleware/authentication-middleware";

const paymentRouter = express.Router();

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

// Webhook route - NO authentication, raw body handled in index.ts
paymentRouter.post("/webhook", handleWebhook);

export default paymentRouter;