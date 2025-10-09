"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const booking_1 = require("../application/booking");
const authentication_middleware_1 = __importDefault(require("./middleware/authentication-middleware"));
const bookingRouter = express_1.default.Router();
bookingRouter
    .route("/")
    .post(authentication_middleware_1.default, booking_1.createBooking)
    .get(authentication_middleware_1.default, booking_1.getUserBookings);
bookingRouter
    .route("/availability")
    .get(booking_1.checkRoomAvailability);
bookingRouter
    .route("/:id")
    .get(authentication_middleware_1.default, booking_1.getBookingById);
exports.default = bookingRouter;
//# sourceMappingURL=booking.js.map