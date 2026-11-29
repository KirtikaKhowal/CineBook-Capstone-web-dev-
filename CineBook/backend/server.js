const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const movieRoutes = require("./routes/movieRoutes");
const theatreRoutes = require("./routes/theatreRoutes");
const showRoutes = require("./routes/showRoutes");
const tmdbRoutes = require("./routes/tmdbRoutes");
const anakinRoutes = require("./routes/anakinRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/movies", movieRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/theatres", theatreRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/tmdb", tmdbRoutes);
app.use("/api/anakin", anakinRoutes);
app.use("/api/bookings", bookingRoutes);

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected Successfully!"))
  .catch((error) => console.log("MongoDB Error:", error.message));

// Health / Test API
app.get("/", (req, res) => {
  res.json({
    service: "CineBook API",
    status: "ok",
    mongoConnected: mongoose.connection.readyState === 1
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`CineBook server running on port ${PORT}`);
});
