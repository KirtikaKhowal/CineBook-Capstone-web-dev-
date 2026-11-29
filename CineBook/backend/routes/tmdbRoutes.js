const express = require("express");
const axios = require("axios");

const router = express.Router();

const TMDB_BASE_URL = "https://api.themoviedb.org/3";

const tmdb = axios.create({
  baseURL: TMDB_BASE_URL,
  timeout: 15000,
  headers: {
    Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
    accept: "application/json"
  }
});

// 1. Now Playing Movies
router.get("/now-playing", async (req, res) => {
  try {
    const params = {
      language: req.query.language || "en-US",
      page: req.query.page || 1
    };
    if (req.query.region) {
      params.region = req.query.region;
    }

    const response = await tmdb.get("/movie/now_playing", { params });
    res.json(response.data.results);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch now playing movies",
      error: error.response?.data || error.message
    });
  }
});

// 2. Popular Movies
router.get("/popular", async (req, res) => {
  try {
    const params = {
      language: req.query.language || "en-US",
      page: req.query.page || 1
    };
    if (req.query.region) {
      params.region = req.query.region;
    }

    const response = await tmdb.get("/movie/popular", { params });
    res.json(response.data.results);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch popular movies",
      error: error.response?.data || error.message
    });
  }
});

// 3. Trending Movies
router.get("/trending", async (req, res) => {
  try {
    const response = await tmdb.get("/trending/movie/week", {
      params: {
        language: req.query.language || "en-US",
        page: req.query.page || 1
      }
    });
    res.json(response.data.results);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch trending movies",
      error: error.response?.data || error.message
    });
  }
});

// 4. Upcoming / Coming Soon Movies (placed before /:id)
router.get("/upcoming", async (req, res) => {
  try {
    const params = {
      language: req.query.language || "en-US",
      page: req.query.page || 1
    };
    if (req.query.region) {
      params.region = req.query.region;
    }

    const response = await tmdb.get("/movie/upcoming", { params });
    res.json(response.data.results);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch upcoming movies",
      error: error.response?.data || error.message
    });
  }
});

// 5. Search Movies
router.get("/search", async (req, res) => {
  try {
    const query = String(req.query.q || "").trim();
    if (!query) {
      return res.json([]);
    }

    const response = await tmdb.get("/search/movie", {
      params: {
        query,
        language: req.query.language || "en-US",
        page: req.query.page || 1
      }
    });
    res.json(response.data.results);
  } catch (error) {
    res.status(500).json({
      message: "Failed to search movies",
      error: error.response?.data || error.message
    });
  }
});

// 6. Movie Details
router.get("/:id", async (req, res) => {
  try {
    const response = await tmdb.get(`/movie/${req.params.id}`, {
      params: {
        language: req.query.language || "en-US",
        append_to_response: "credits,videos"
      }
    });
    res.json(response.data);
  } catch (error) {
    const status = error.response?.status || 500;
    res.status(status).json({
      message: "Failed to fetch movie details",
      error: error.response?.data || error.message
    });
  }
});

module.exports = router;
