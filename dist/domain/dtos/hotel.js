"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SearchHotelDTO = exports.CreateHotelDTO = void 0;
const zod_1 = require("zod");
exports.CreateHotelDTO = zod_1.z.object({
    name: zod_1.z.string().min(3).max(100),
    description: zod_1.z.string().min(20).max(1000),
    image: zod_1.z.string().url(),
    location: zod_1.z.string().min(3),
    address: zod_1.z.string().min(10),
    city: zod_1.z.string().min(2),
    country: zod_1.z.string().min(2),
    latitude: zod_1.z.coerce.number().min(-90).max(90),
    longitude: zod_1.z.coerce.number().min(-180).max(180),
    price: zod_1.z.number().min(1).max(100000),
    rating: zod_1.z.number().min(0).max(5).optional().default(0),
    maxGuests: zod_1.z.number().min(1).max(5),
    beds: zod_1.z.number().min(1).max(4),
    category: zod_1.z.enum(["luxury", "boutique", "business", "resort", "budget"]),
    roomType: zod_1.z.enum(["single", "double", "twin", "suite", "deluxe", "presidential", "studio", "apartment"]),
    amenities: zod_1.z.array(zod_1.z.string()).optional().default([]),
    phoneNumber: zod_1.z.string().min(10),
    email: zod_1.z.string().email(),
    totalRooms: zod_1.z.number().min(1).max(50).optional().default(5),
});
exports.SearchHotelDTO = zod_1.z.object({
    query: zod_1.z.string().min(1),
});
//# sourceMappingURL=hotel.js.map