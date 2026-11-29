const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true
    },

    description: {
        type: String,
        required: true
    },

    genre: {
        type: String,
        required: true
    },

    language: {
        type: String,
        required: true
    },

    duration: {
        type: Number,
        required: true
    },

    releaseDate: {
        type: Date
    },

    poster: {
        type: String
    },

    rating: {
        type: Number,
        default: 0
    },

    cast: {
        type: [String],
        default: []
    }

}, { timestamps: true });

module.exports = mongoose.model("Movie", movieSchema);