const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        lowercase: true,
        trim: true,
        sparse: true,
        unique: true
    },

    phone: {
        type: String,
        sparse: true,
        unique: true
    },

    password: {
        type: String,
        default: null
    },

    firebaseUid: {
        type: String,
        sparse: true,
        unique: true
    },

    authProvider: {
        type: String,
        enum: ["email", "google", "phone"],
        default: "email"
    }

}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);