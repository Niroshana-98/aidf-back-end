"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateCheckoutSessionDTO = exports.CreateBookingDTO = void 0;
const zod_1 = require("zod");
exports.CreateBookingDTO = zod_1.z.object({
    hotelId: zod_1.z.string().min(1),
    checkIn: zod_1.z.string().datetime(),
    checkOut: zod_1.z.string().datetime(),
    guests: zod_1.z.number().min(1).max(10),
});
exports.CreateCheckoutSessionDTO = zod_1.z.object({
    bookingId: zod_1.z.string().min(1),
});
//# sourceMappingURL=booking.js.map