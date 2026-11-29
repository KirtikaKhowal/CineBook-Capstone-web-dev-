const mongoose = require("mongoose");

const reservedSeatSchema = new mongoose.Schema(
  {
    showKey: {
      type: String,
      required: true,
      index: true
    },
    seatId: {
      type: String,
      required: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

// Atomic DB-level duplicate-booking prevention per show + seat
reservedSeatSchema.index({ showKey: 1, seatId: 1 }, { unique: true });

module.exports = mongoose.model("ReservedSeat", reservedSeatSchema);
