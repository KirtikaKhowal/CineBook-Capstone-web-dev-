const express = require("express");
const router = express.Router();

const Theatre = require("../models/Theatre");

// 1. Add Theatre
router.post("/add", async (req, res) => {
    try {
        const theatre = new Theatre(req.body);

        await theatre.save();

        res.status(201).json({
            message: "Theatre added successfully!",
            theatre
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 2. Get All Theatres
router.get("/", async (req, res) => {
    try {
        const theatres = await Theatre.find();

        res.status(200).json(theatres);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 3. Get Theatre By City
router.get("/city/:city", async (req, res) => {
    try {
        const theatres = await Theatre.find({
            city: new RegExp(`^${req.params.city}$`, "i")
        });

        res.status(200).json(theatres);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 4. Get Single Theatre
router.get("/:id", async (req, res) => {
    try {
        const theatre = await Theatre.findById(req.params.id);

        if (!theatre) {
            return res.status(404).json({
                message: "Theatre not found"
            });
        }

        res.status(200).json(theatre);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 5. Delete Theatre
router.delete("/:id", async (req, res) => {
    try {
        const theatre = await Theatre.findByIdAndDelete(req.params.id);

        if (!theatre) {
            return res.status(404).json({
                message: "Theatre not found"
            });
        }

        res.status(200).json({
            message: "Theatre deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;