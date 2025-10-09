import express from "express";
import {
  createCheckoutSession,
  retrieveSessionStatus,
} from "../application/payment";
import isAuthenticated from "./middleware/authentication-middleware";

const paymentRouter = express.Router();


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
