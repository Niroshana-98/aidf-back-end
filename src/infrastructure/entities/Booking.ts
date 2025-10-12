import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
  },
  hotelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Hotel",
    required: true,
  },
  checkIn: {
    type: Date,
    required: true,
  },
  checkOut: {
    type: Date,
    required: true,
  },
  roomNumber: {
    type: Number,
    required: true,
  },
  guest: {
    type: Number,
    required: true,
  },
  paymentStatus: {
    type: String,
    enum: ["PENDING", "PAID"],
    default: "PENDING",
  },
  paymentMethod: {
    type: String,
    default: 'CARD',
  },
  totalAmount: {
    type: Number,
    required: true,
  },
  stripeSessionId: {
    type: String,
  },
  customerPhone: {
    type: String,
  },
  customerEmail: {
    type: String,
  },
  customerName: {
    type: String,
  },
},
{
  timestamps: true,
}
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
