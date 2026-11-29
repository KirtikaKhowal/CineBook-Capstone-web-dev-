const express = require("express");
const crypto = require("crypto");
const router = express.Router();

const Booking = require("../models/Booking");
const ReservedSeat = require("../models/ReservedSeat");
const authMiddleware = require("../middleware/authMiddleware");

function buildShowKey({ regionCode = "NCR", venueCode = "BMS", sessionId, showDate }) {
  return `${String(regionCode).toUpperCase()}_${String(venueCode || "BMS").toUpperCase()}_${String(sessionId)}_${String(showDate)}`;
}

// Get reserved seats for a specific show in CineBook MongoDB
router.get("/occupied", async (req, res) => {
  try {
    const { showKey, regionCode, venueCode, sessionId, showDate } = req.query;
    const resolvedKey =
      showKey ||
      (sessionId && showDate
        ? buildShowKey({ regionCode, venueCode, sessionId, showDate })
        : null);

    if (!resolvedKey) {
      return res.status(400).json({
        message: "showKey or (sessionId and showDate) query parameters are required"
      });
    }

    const reserved = await ReservedSeat.find({ showKey: resolvedKey }).select("seatId -_id");
    res.status(200).json({
      showKey: resolvedKey,
      occupiedSeats: reserved.map((r) => r.seatId)
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch occupied seats", error: error.message });
  }
});

// Create a demo booking with atomic seat reservation & duplicate prevention
router.post("/", authMiddleware, async (req, res) => {
  const {
    tmdbMovieId,
    movieTitle,
    posterPath,
    eventCode,
    regionCode,
    cityName,
    venueCode,
    venueName,
    venueLocation,
    showDate,
    showTime,
    sessionId,
    screenAttr,
    seats
  } = req.body;

  if (!tmdbMovieId || !movieTitle || !regionCode || !venueName || !showDate || !showTime || !sessionId) {
    return res.status(400).json({
      message: "Missing required show or movie booking details"
    });
  }

  if (!Array.isArray(seats) || seats.length === 0 || seats.length > 10) {
    return res.status(400).json({
      message: "Please select between 1 and 10 seats"
    });
  }

  // Deduplicate seat IDs and validate fields
  const uniqueSeatsMap = new Map();
  for (const s of seats) {
    if (!s?.seatId || !s?.row || typeof s?.number !== "number" || !s?.category || typeof s?.price !== "number" || s.price <= 0) {
      return res.status(400).json({ message: "Invalid seat payload" });
    }
    uniqueSeatsMap.set(String(s.seatId).toUpperCase(), {
      seatId: String(s.seatId).toUpperCase(),
      row: String(s.row).toUpperCase(),
      number: s.number,
      category: String(s.category),
      price: Math.round(s.price)
    });
  }
  const normalizedSeats = Array.from(uniqueSeatsMap.values());

  const subtotal = normalizedSeats.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = Math.round(subtotal * 0.08 + normalizedSeats.length * 15);
  const totalAmount = subtotal + convenienceFee;

  const showKey = buildShowKey({ regionCode, venueCode, sessionId, showDate });
  const bookingReference = `CB-${showDate.slice(2)}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const booking = new Booking({
    user: req.user.id,
    bookingReference,
    tmdbMovieId: String(tmdbMovieId),
    movieTitle,
    posterPath: posterPath || "",
    eventCode: eventCode || "",
    regionCode: String(regionCode).toUpperCase(),
    cityName: cityName || "Delhi-NCR",
    venueCode: venueCode || "",
    venueName,
    venueLocation: venueLocation || "",
    showDate,
    showTime,
    sessionId: String(sessionId),
    screenAttr: screenAttr || "",
    showKey,
    seats: normalizedSeats,
    subtotal,
    convenienceFee,
    totalAmount,
    currency: "INR",
    isDemoBooking: true,
    status: "CONFIRMED"
  });

  try {
    await booking.save();

    // Atomically claim each seat via unique index { showKey, seatId }
    const seatDocs = normalizedSeats.map((s) => ({
      showKey,
      seatId: s.seatId,
      booking: booking._id,
      user: req.user.id
    }));

    try {
      await ReservedSeat.insertMany(seatDocs, { ordered: true });
    } catch (seatErr) {
      // Roll back booking and any partial seats inserted in this request
      await ReservedSeat.deleteMany({ booking: booking._id });
      await Booking.findByIdAndDelete(booking._id);

      if (seatErr.code === 11000) {
        return res.status(409).json({
          message: "One or more selected seats have already been reserved for this show. Please select different seats."
        });
      }
      throw seatErr;
    }

    res.status(201).json({
      message: "Demo booking confirmed successfully!",
      booking
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to complete booking", error: error.message });
  }
});

// Get logged-in user's booking history
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch booking history", error: error.message });
  }
});

// Get single booking owned by user
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.status(200).json(booking);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch booking", error: error.message });
  }
});

// Cancel a booking and release reserved seats
router.patch("/:id/cancel", authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.status === "CANCELLED") {
      return res.status(400).json({ message: "Booking is already cancelled" });
    }

    booking.status = "CANCELLED";
    await booking.save();
    await ReservedSeat.deleteMany({ booking: booking._id });

    res.status(200).json({
      message: "Booking cancelled and seats released.",
      booking
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to cancel booking", error: error.message });
  }
});

module.exports = router;
