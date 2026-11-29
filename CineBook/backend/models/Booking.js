const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    seatId: { type: String, required: true },
    row: { type: String, required: true },
    number: { type: Number, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true }
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    bookingReference: {
      type: String,
      required: true,
      unique: true
    },
    tmdbMovieId: {
      type: String,
      required: true
    },
    movieTitle: {
      type: String,
      required: true
    },
    posterPath: {
      type: String,
      default: ""
    },
    eventCode: {
      type: String,
      default: ""
    },
    regionCode: {
      type: String,
      required: true
    },
    cityName: {
      type: String,
      default: "Delhi-NCR"
    },
    venueCode: {
      type: String,
      default: ""
    },
    venueName: {
      type: String,
      required: true
    },
    venueLocation: {
      type: String,
      default: ""
    },
    showDate: {
      type: String,
      required: true
    },
    showTime: {
      type: String,
      required: true
    },
    sessionId: {
      type: String,
      required: true
    },
    screenAttr: {
      type: String,
      default: ""
    },
    showKey: {
      type: String,
      required: true,
      index: true
    },
    seats: {
      type: [seatSchema],
      required: true,
      validate: [(arr) => arr.length > 0, "At least one seat must be selected"]
    },
    subtotal: {
      type: Number,
      required: true
    },
    convenienceFee: {
      type: Number,
      required: true
    },
    totalAmount: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: "INR"
    },
    isDemoBooking: {
      type: Boolean,
      default: true
    },
    status: {
      type: String,
      enum: ["CONFIRMED", "CANCELLED"],
      default: "CONFIRMED"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
