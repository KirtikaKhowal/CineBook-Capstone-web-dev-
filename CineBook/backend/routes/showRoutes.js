const express = require("express");
const router = express.Router();
const Show = require("../models/Show");

// Create a show
router.post("/add", async (req, res) => {
  try {
    const show = new Show(req.body);
    await show.save();
    res.status(201).json({ message: "Show added successfully!", show });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Get all shows (optionally filter by movie, theatre, date)
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.movie) filter.movie = req.query.movie;
    if (req.query.theatre) filter.theatre = req.query.theatre;
    if (req.query.date) filter.date = req.query.date;

    const shows = await Show.find(filter)
      .populate("movie")
      .populate("theatre")
      .sort({ date: 1, time: 1 });

    res.status(200).json(shows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single show
router.get("/:id", async (req, res) => {
  try {
    const show = await Show.findById(req.params.id)
      .populate("movie")
      .populate("theatre");

    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }
    res.status(200).json(show);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete show
router.delete("/:id", async (req, res) => {
  try {
    const show = await Show.findByIdAndDelete(req.params.id);
    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }
    res.status(200).json({ message: "Show deleted successfully!" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
