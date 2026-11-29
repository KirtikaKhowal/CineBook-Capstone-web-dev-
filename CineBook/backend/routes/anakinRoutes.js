const express = require("express");
const router = express.Router();

const {
  DEFAULT_CITY,
  getCached,
  setCached,
  getTodayISTDateCode,
  runWireAction,
  runAnakinSearch,
  getRegions,
  discoverCityMovies
} = require("../utils/anakinClient");
const {
  findBestBookMyShowMatch,
  scoreTitleMatch
} = require("../utils/movieMatcher");

function cleanBmsSearchTitle(raw = "") {
  return String(raw)
    .replace(/\(\d{4}\).*$/i, "")
    .replace(/\s*-\s*Movie.*$/i, "")
    .replace(/\s*\|\s*Reviews.*$/i, "")
    .trim();
}

function parseSearchResultsToCandidates(results = [], regionSlug = "") {
  const seen = new Map();
  const slugLower = String(regionSlug || "").toLowerCase();

  for (const item of results) {
    const url = item?.url || "";
    const match = url.match(/in\.bookmyshow\.com\/movies\/(?:([^/]+)\/)?([^/]+)\/(ET\d+)/i);
    if (!match) continue;

    const urlRegion = (match[1] || "").toLowerCase();
    const movieSlug = match[2] || "";
    const eventCode = match[3].toUpperCase();
    const title = cleanBmsSearchTitle(item.title) || movieSlug.replace(/-/g, " ");
    const matchesRegion =
      Boolean(slugLower && urlRegion === slugLower) ||
      (slugLower === "national-capital-region-ncr" && urlRegion === "delhi-ncr");

    const existing = seen.get(eventCode);
    if (!existing || (matchesRegion && !existing.isRegionalUrl)) {
      seen.set(eventCode, {
        event_code: eventCode,
        title,
        slug_title: movieSlug.replace(/-/g, " "),
        url,
        isRegionalUrl: matchesRegion,
        source: "anakin_search"
      });
    }
  }

  return Array.from(seen.values());
}

function handleAnakinError(res, error, fallbackMessage) {
  const status = error.statusCode || error.response?.status || 500;
  const details = error.details || error.response?.data || error.message;
  console.error(`Anakin Error (${fallbackMessage}):`, details);

  if (status === 504) {
    return res.status(504).json({
      status: "timeout",
      job_id: error.jobId,
      message: error.message
    });
  }

  return res.status(status >= 400 && status < 600 ? status : 500).json({
    message: fallbackMessage,
    error: typeof details === "string" ? details : details?.message || error.message
  });
}

// 1. GET /api/anakin/regions - Supported BookMyShow regions/cities
router.get("/regions", async (req, res) => {
  try {
    const regions = await getRegions();
    res.json(regions);
  } catch (error) {
    // Graceful fallback if Anakin is temporarily unreachable, clearly marked
    console.error("Regions fetch error:", error.message);
    res.status(200).json({
      default_city: DEFAULT_CITY,
      top_cities: [DEFAULT_CITY],
      other_cities: [],
      fallback: true,
      warning: "Live regions temporarily unavailable; using default Delhi-NCR region."
    });
  }
});

// 2. POST /api/anakin/discover - Discover BookMyShow listings & event codes for a city
router.post("/discover", async (req, res) => {
  try {
    const {
      region_code = DEFAULT_CITY.code,
      region_slug = DEFAULT_CITY.slug,
      lat = DEFAULT_CITY.lat,
      lon = DEFAULT_CITY.lng
    } = req.body || {};

    if (!region_code && !region_slug) {
      return res.status(400).json({
        message: "region_code or region_slug is required"
      });
    }

    const discovery = await discoverCityMovies({
      region_code,
      region_slug,
      lat,
      lon
    });

    res.json(discovery);
  } catch (error) {
    handleAnakinError(res, error, "Failed to discover BookMyShow movies for region");
  }
});

// 3. POST /api/anakin/match-movie - Automatic TMDB -> BookMyShow event_code matching
router.post("/match-movie", async (req, res) => {
  try {
    const {
      title,
      original_title,
      region_code = DEFAULT_CITY.code,
      region_slug = DEFAULT_CITY.slug,
      lat = DEFAULT_CITY.lat,
      lon = DEFAULT_CITY.lng
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ message: "Movie title is required for matching" });
    }

    const cleanTitle = String(title).trim();
    const code = String(region_code || DEFAULT_CITY.code).toUpperCase();
    const slug = String(region_slug || DEFAULT_CITY.slug).toLowerCase();
    const matchCacheKey = `bms_match_${code}_${cleanTitle.toLowerCase()}`;
    const cachedMatch = getCached(matchCacheKey);
    if (cachedMatch) {
      return res.json({ ...cachedMatch, cached: true });
    }

    // Step A: Discover regional movies on BookMyShow
    const discovery = await discoverCityMovies({
      region_code: code,
      region_slug: slug,
      lat,
      lon
    });

    let matchResult = findBestBookMyShowMatch(
      { title: cleanTitle, original_title },
      discovery.movies,
      0.72
    );
    let strategy = "regional_listing_discovery";

    // Step B: Fallback to Anakin Search for movies not on the top regional page
    if (!matchResult.matched) {
      try {
        const searchRes = await runAnakinSearch(
          `in.bookmyshow.com/movies ${cleanTitle}`,
          6
        );
        const searchCandidates = parseSearchResultsToCandidates(
          searchRes?.results || [],
          slug
        );
        const searchMatch = findBestBookMyShowMatch(
          { title: cleanTitle, original_title },
          searchCandidates,
          0.72
        );

        if (searchMatch.matched) {
          matchResult = searchMatch;
          strategy = "anakin_search_fallback";
        } else if (searchMatch.candidates.length > 0 && matchResult.candidates.length === 0) {
          matchResult.candidates = searchMatch.candidates;
        }
      } catch (searchErr) {
        console.warn("Anakin search fallback warning:", searchErr.message);
      }
    }

    const responsePayload = {
      matched: matchResult.matched,
      query_title: cleanTitle,
      region_code: code,
      region_slug: slug,
      event_code: matchResult.best?.event_code || null,
      matched_title: matchResult.best?.title || null,
      confidence: matchResult.best?.confidence || 0,
      match_reason: matchResult.best?.match_reason || null,
      match_strategy: matchResult.matched ? strategy : "none",
      bms_url: matchResult.best?.url || null,
      discovered_count: discovery.movie_count,
      candidates: matchResult.candidates.map((c) => ({
        event_code: c.event_code,
        title: c.title,
        confidence: c.confidence,
        match_reason: c.match_reason,
        url: c.url
      }))
    };

    if (responsePayload.matched) {
      setCached(matchCacheKey, responsePayload, 15 * 60 * 1000);
    }

    res.json({ ...responsePayload, cached: false });
  } catch (error) {
    handleAnakinError(res, error, "Failed to match movie with BookMyShow");
  }
});

// 4. GET /api/anakin/movie-details/:eventCode - Fetch BookMyShow movie details
router.get("/movie-details/:eventCode", async (req, res) => {
  try {
    const eventCode = String(req.params.eventCode || "").trim().toUpperCase();
    if (!/^ET\d+$/i.test(eventCode)) {
      return res.status(400).json({ message: "Valid BookMyShow event_code (e.g. ET00451914) is required" });
    }

    const regionCode = String(req.query.region_code || DEFAULT_CITY.code).toUpperCase();
    const cacheKey = `bms_details_${eventCode}_${regionCode}`;
    const cached = getCached(cacheKey);
    if (cached) return res.json({ ...cached, cached: true });

    const result = await runWireAction("bms_movie_details", {
      event_code: eventCode,
      region_code: regionCode
    });

    setCached(cacheKey, result, 30 * 60 * 1000);
    res.json({ ...result, cached: false });
  } catch (error) {
    handleAnakinError(res, error, "Failed to fetch BookMyShow movie details");
  }
});

// 5. POST /api/anakin/showtimes - Fetch real theatre showtimes via bms_movie_showtimes
router.post("/showtimes", async (req, res) => {
  try {
    let {
      event_code,
      movie_title,
      original_title,
      region_code = DEFAULT_CITY.code,
      region_slug = DEFAULT_CITY.slug,
      date_code
    } = req.body || {};

    const cleanRegionCode = String(region_code || DEFAULT_CITY.code).trim().toUpperCase();
    const cleanDateCode = String(date_code || getTodayISTDateCode()).trim();

    if (cleanDateCode !== "today" && !/^\d{8}$/.test(cleanDateCode)) {
      return res.status(400).json({
        message: "date_code must be in YYYYMMDD format (or 'today')"
      });
    }

    // Optional automatic matching if event_code was not supplied directly
    let matchMetadata = null;
    if (!event_code && movie_title) {
      const discovery = await discoverCityMovies({
        region_code: cleanRegionCode,
        region_slug
      });
      const matchResult = findBestBookMyShowMatch(
        { title: movie_title, original_title },
        discovery.movies,
        0.72
      );
      if (matchResult.matched) {
        event_code = matchResult.best.event_code;
        matchMetadata = matchResult.best;
      }
    }

    if (!event_code || !String(event_code).trim()) {
      return res.status(400).json({
        message: "event_code is required (or provide movie_title for automatic matching)"
      });
    }

    const cleanEventCode = String(event_code).trim().toUpperCase();
    const showtimeCacheKey = `bms_showtimes_${cleanEventCode}_${cleanRegionCode}_${cleanDateCode}`;
    const cached = getCached(showtimeCacheKey);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    const result = await runWireAction("bms_movie_showtimes", {
      event_code: cleanEventCode,
      region_code: cleanRegionCode,
      date_code: cleanDateCode
    });

    const payload = {
      ...result,
      matched_movie: matchMetadata,
      cached: false
    };

    // Cache showtimes briefly (2 minutes)
    if (result?.data?.data) {
      setCached(showtimeCacheKey, payload, 2 * 60 * 1000);
    }

    return res.json(payload);
  } catch (error) {
    handleAnakinError(res, error, "Failed to fetch showtimes");
  }
});

module.exports = router;
