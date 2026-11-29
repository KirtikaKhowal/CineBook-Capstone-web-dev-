const express = require("express");
const router = express.Router();

const Movie = require("../models/Movie");

// 1. Add New Movie
router.post("/add", async (req, res) => {
    try {
        const movie = new Movie(req.body);
        await movie.save();

        res.status(201).json({
            message: "Movie added successfully!",
            movie
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 2. Get All Movies
router.get("/", async (req, res) => {
    try {
        const movies = await Movie.find();

        res.status(200).json(movies);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. Get Single Movie
router.get("/:id", async (req, res) => {
    try {
        const movie = await Movie.findById(req.params.id);

        if (!movie) {
            return res.status(404).json({ message: "Movie not found" });
        }

        res.status(200).json(movie);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 4. Delete Movie
router.delete("/:id", async (req, res) => {
    try {
        const movie = await Movie.findByIdAndDelete(req.params.id);

        if (!movie) {
            return res.status(404).json({ message: "Movie not found" });
        }

        res.status(200).json({ message: "Movie deleted successfully!" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
// 5. Update Movie
router.put("/:id", async (req, res) => {
    try {
        const movie = await Movie.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!movie) {
            return res.status(404).json({
                message: "Movie not found"
            });
        }

        res.status(200).json({
            message: "Movie updated successfully!",
            movie
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;