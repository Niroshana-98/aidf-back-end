"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const payment_1 = require("../application/payment");
const authentication_middleware_1 = __importDefault(require("./middleware/authentication-middleware"));
const body_parser_1 = __importDefault(require("body-parser"));
const paymentRouter = express_1.default.Router();
// ✅ Webhook route — must use raw body
paymentRouter.post("/webhook", body_parser_1.default.raw({ type: "application/json" }), payment_1.handleWebhook);
// Authenticated routes
paymentRouter.post("/create-checkout-session", authentication_middleware_1.default, payment_1.createCheckoutSession);
paymentRouter.get("/session-status", authentication_middleware_1.default, payment_1.retrieveSessionStatus);
exports.default = paymentRouter;
//# sourceMappingURL=payment.js.map