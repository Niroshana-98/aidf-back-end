"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const hotelSchema = new mongoose_1.default.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 100,
    },
    description: {
        type: String,
        required: true,
        minlength: 20,
        maxlength: 1000,
    },
    image: {
        type: String,
        required: true,
    },
    location: {
        type: String,
        required: true,
    },
    address: {
        type: String,
        required: true,
        minlength: 10,
    },
    city: {
        type: String,
        required: true,
        minlength: 2,
    },
    country: {
        type: String,
        required: true,
        minlength: 2,
    },
    latitude: {
        type: Number,
        required: false,
        min: -90,
        max: 90,
    },
    longitude: {
        type: Number,
        required: false,
        min: -180,
        max: 180,
    },
    price: {
        type: Number,
        required: true,
        min: 1,
        max: 100000,
    },
    rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0,
    },
    maxGuests: {
        type: Number,
        required: true,
        min: 1,
        max: 4,
    },
    beds: {
        type: Number,
        required: true,
        min: 1,
        max: 3,
    },
    category: {
        type: String,
        required: true,
        enum: ["luxury", "boutique", "business", "resort", "budget"],
    },
    roomType: {
        type: String,
        required: true,
        enum: ["single", "double", "twin", "suite", "deluxe", "presidential", "studio", "apartment"],
    },
    amenities: {
        type: [String],
        default: [],
    },
    phoneNumber: {
        type: String,
        required: true,
        minlength: 10,
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        match: [/.+\@.+\..+/, "Please fill a valid email address"],
    },
    // Optional: reviews if you plan to add later
    reviews: [
        {
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: "Review",
        },
    ],
    embedding: {
        type: [Number],
        default: [],
    },
    stripePriceId: {
        type: String,
        required: false,
    },
    totalRooms: {
        type: Number,
        required: true,
        min: 1,
        max: 50,
        default: 5,
    },
}, { timestamps: true } // adds createdAt, updatedAt
);
const Hotel = mongoose_1.default.model("Hotel", hotelSchema);
exports.default = Hotel;
//# sourceMappingURL=Hotel.js.map