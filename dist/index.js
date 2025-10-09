"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = __importDefault(require("body-parser"));
const express_2 = require("@clerk/express");
const clerk_1 = __importDefault(require("./api/clerk"));
const hotel_1 = __importDefault(require("./api/hotel"));
const db_1 = __importDefault(require("./infrastructure/db"));
const review_1 = __importDefault(require("./api/review"));
const location_1 = __importDefault(require("./api/location"));
const booking_1 = __importDefault(require("./api/booking"));
const payment_1 = __importDefault(require("./api/payment"));
const global_error_handling_middleware_1 = __importDefault(require("./api/middleware/global-error-handling-middleware"));
const app = (0, express_1.default)();
// ⚠️ IMPORTANT: Webhooks need raw body, so add this BEFORE express.json()
app.post("/api/payments/webhook", body_parser_1.default.raw({ type: "application/json" }), (req, res, next) => next());
// Convert HTTP payloads into JS objects
app.use(express_1.default.json());
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL, // your frontend
    credentials: true,
}));
app.use((0, express_2.clerkMiddleware)());
app.use("/api/clerk", clerk_1.default);
app.use("/api/hotels", hotel_1.default);
app.use("/api/reviews", review_1.default);
app.use("/api/locations", location_1.default);
app.use("/api/bookings", booking_1.default);
app.use("/api/payments", payment_1.default);
app.use(global_error_handling_middleware_1.default);
(0, db_1.default)();
const PORT = 8000;
app.listen(PORT, () => {
    console.log("Server is listening on PORT: ", PORT);
});
//# sourceMappingURL=index.js.map