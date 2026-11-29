const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const { firebaseAuth } = require("../config/firebaseAdmin");

// Generate CineBook JWT
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// Format user response
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email || null,
  phone: user.phone || null,
  authProvider: user.authProvider
});


// ========================================
// EMAIL + PASSWORD SIGNUP
// ========================================

router.post("/signup", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      authProvider: "email"
    });

    res.status(201).json({
      message: "Signup successful!",
      token: generateToken(user),
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Signup Error:", error.message);
    res.status(500).json({ message: "Signup failed" });
  }
});


// ========================================
// EMAIL + PASSWORD LOGIN
// ========================================

router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({ email });

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    res.status(200).json({
      message: "Login successful!",
      token: generateToken(user),
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Login Error:", error.message);
    res.status(500).json({ message: "Login failed" });
  }
});


// ========================================
// GOOGLE LOGIN + PHONE OTP LOGIN
// ========================================

router.post("/firebase-login", async (req, res) => {
  try {
    const { idToken, name: requestedName } = req.body;

    if (!idToken) {
      return res.status(400).json({
        message: "Firebase ID token is required"
      });
    }

    // Verify Firebase ID token
    const decodedToken = await firebaseAuth.verifyIdToken(idToken);

    const firebaseUid = decodedToken.uid;
    const provider = decodedToken.firebase.sign_in_provider;

    let authProvider;
    let email = decodedToken.email
      ? decodedToken.email.toLowerCase()
      : undefined;

    let phone = decodedToken.phone_number || undefined;

    // Allow only Google and Phone authentication
    if (provider === "google.com") {
      authProvider = "google";

      if (!email || !decodedToken.email_verified) {
        return res.status(400).json({
          message: "Verified Google email is required"
        });
      }

    } else if (provider === "phone") {
      authProvider = "phone";

      if (!phone) {
        return res.status(400).json({
          message: "Verified phone number is required"
        });
      }

    } else {
      return res.status(400).json({
        message: "Unsupported login provider"
      });
    }

    // First check Firebase UID
    let user = await User.findOne({ firebaseUid });

    if (!user) {

      // Check existing account with same email
      if (email) {
        const existingEmailUser = await User.findOne({ email });

        if (existingEmailUser) {
          return res.status(409).json({
            message: "An account with this email already exists. Please use your original login method."
          });
        }
      }

      // Check existing account with same phone
      if (phone) {
        const existingPhoneUser = await User.findOne({ phone });

        if (existingPhoneUser) {
          return res.status(409).json({
            message: "An account with this phone number already exists."
          });
        }
      }

      const name = String(
        requestedName || decodedToken.name || ""
      ).trim();

      if (!name) {
        return res.status(400).json({
          message: "Please provide your name"
        });
      }

      user = await User.create({
        name,
        ...(email && { email }),
        ...(phone && { phone }),
        firebaseUid,
        authProvider
      });

    }

    res.status(200).json({
      message: "Firebase login successful!",
      token: generateToken(user),
      user: formatUser(user)
    });

  } catch (error) {
    console.error("Firebase Login Error:", error.message);

    res.status(401).json({
      message: "Firebase authentication failed"
    });
  }
});


// ========================================
// GET PROFILE
// ========================================

router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "Profile fetched successfully!",
      user
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});


// ========================================
// UPDATE PROFILE
// ========================================

router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();

    if (!name) {
      return res.status(400).json({
        message: "Name is required"
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "Profile updated successfully!",
      user
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;