const axios = require("axios");

const ANAKIN_WIRE_URL = "https://anakin.io";
const ANAKIN_API_URL = "https://api.anakin.io";

const DEFAULT_CITY = {
  name: "Delhi-NCR",
  code: "NCR",
  slug: "national-capital-region-ncr",
  lat: "28.6139",
  lng: "77.209"
};

// Simple in-memory TTL cache to reduce duplicate Anakin credit calls and improve latency
const cache = new Map();

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value, ttlMs) {
  cache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
}

function getHeaders() {
  const apiKey = process.env.ANAKIN_API_KEY;
  if (!apiKey) {
    throw new Error("ANAKIN_API_KEY is not configured in backend environment");
  }
  return {
    "X-API-Key": apiKey,
    "Content-Type": "application/json"
  };
}

function getTodayISTDateCode() {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  return formatter.format(new Date()).replace(/-/g, "");
}

/**
 * Runs an Anakin Wire asynchronous action and polls until completion or timeout.
 */
async function runWireAction(actionId, params = {}, options = {}) {
  const maxAttempts = options.maxAttempts ?? 20;
  const pollIntervalMs = options.pollIntervalMs ?? 1500;
  const requestTimeoutMs = options.requestTimeoutMs ?? 25000;
  const headers = getHeaders();

  const submitRes = await axios.post(
    `${ANAKIN_WIRE_URL}/v1/wire/task`,
    { action_id: actionId, params },
    { headers, timeout: requestTimeoutMs }
  );

  if (submitRes.data?.status === "completed") {
    return submitRes.data;
  }

  const jobId = submitRes.data?.job_id;
  if (!jobId) {
    return submitRes.data;
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));

    const pollRes = await axios.get(
      `${ANAKIN_WIRE_URL}/v1/wire/jobs/${jobId}`,
      { headers, timeout: requestTimeoutMs }
    );

    const status = pollRes.data?.status;
    if (status === "completed") {
      return pollRes.data;
    }

    if (status === "failed") {
      const err = new Error(
        pollRes.data?.error || pollRes.data?.message || `Anakin job ${actionId} failed`
      );
      err.statusCode = 502;
      err.details = pollRes.data;
      throw err;
    }
  }

  const timeoutErr = new Error(`Anakin job ${actionId} timed out while processing`);
  timeoutErr.statusCode = 504;
  timeoutErr.jobId = jobId;
  throw timeoutErr;
}

/**
 * Scrapes a URL via Anakin's URL scraper API and polls until completed.
 */
async function runUrlScraper(url, options = {}) {
  const maxAttempts = options.maxAttempts ?? 20;
  const pollIntervalMs = options.pollIntervalMs ?? 2000;
  const requestTimeoutMs = options.requestTimeoutMs ?? 25000;
  const headers = getHeaders();

  const startRes = await axios.post(
    `${ANAKIN_API_URL}/v1/url-scraper`,
    { url },
    { headers, timeout: requestTimeoutMs }
  );

  if (startRes.data?.status === "completed" && (startRes.data?.html || startRes.data?.markdown)) {
    return startRes.data;
  }

  const jobId = startRes.data?.jobId || startRes.data?.job_id || startRes.data?.id;
  if (!jobId) {
    return startRes.data;
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));

    const pollRes = await axios.get(
      `${ANAKIN_API_URL}/v1/url-scraper/${jobId}`,
      { headers, timeout: requestTimeoutMs }
    );

    const data = pollRes.data;
    if (data?.status === "completed" || data?.html || data?.markdown) {
      return data;
    }
    if (data?.status === "failed") {
      const err = new Error(data?.error || "Anakin URL scraper failed");
      err.statusCode = 502;
      err.details = data;
      throw err;
    }
  }

  const timeoutErr = new Error("Anakin URL scraper timed out");
  timeoutErr.statusCode = 504;
  timeoutErr.jobId = jobId;
  throw timeoutErr;
}

/**
 * Runs Anakin web search API synchronously.
 */
async function runAnakinSearch(prompt, limit = 6) {
  const headers = getHeaders();
  const response = await axios.post(
    `${ANAKIN_API_URL}/v1/search`,
    { prompt, limit },
    { headers, timeout: 25000 }
  );
  return response.data;
}

/**
 * Extracts BookMyShow movie entries (title, event_code, url, metadata) from scraped HTML/markdown.
 */
function extractBookMyShowMoviesFromHtml(html = "", markdown = "") {
  const movieMap = new Map();

  // Extract from HTML anchor tags linking to /movies/.../ET...
  const anchorRegex = /href="([^"]*\/movies\/[^"]*\/(ET\d+))"[^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRegex.exec(html)) !== null) {
    const rawHref = match[1];
    const eventCode = match[2].toUpperCase();
    const fullUrl = rawHref.startsWith("http")
      ? rawHref
      : `https://in.bookmyshow.com${rawHref}`;
    const innerHtml = match[3];
    const cleanText = innerHtml
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, " ")
      .trim();

    // Extract poster image alt or src if present inside anchor
    const imgAltMatch = innerHtml.match(/alt="([^"]+)"/i);
    const imgSrcMatch = innerHtml.match(/src="([^"]+)"/i);

    let title = imgAltMatch ? imgAltMatch[1].trim() : cleanText;
    if (!title && cleanText) title = cleanText;

    // Derive slug title as fallback
    const slugMatch = rawHref.match(/\/movies\/(?:[^/]+\/)?([^/]+)\/ET\d+/i);
    const slugTitle = slugMatch
      ? slugMatch[1].replace(/-/g, " ").trim()
      : "";

    // Check if this is a regional canonical URL (/movies/<region-slug>/<movie-slug>/ET...)
    const isRegionalUrl = /\/movies\/[^/]+\/[^/]+\/ET\d+/i.test(rawHref);

    // Extract languages / censor if present in cleanText
    const censorMatch = cleanText.match(/\b(UA\d*\+?|U\/A|U|A|S)\b/);
    const existing = movieMap.get(eventCode);

    if (!existing || (isRegionalUrl && !existing.isRegionalUrl)) {
      movieMap.set(eventCode, {
        event_code: eventCode,
        title: title || slugTitle,
        slug_title: slugTitle,
        raw_text: cleanText,
        censor: censorMatch ? censorMatch[1] : null,
        poster_url: imgSrcMatch ? imgSrcMatch[1] : null,
        url: fullUrl,
        isRegionalUrl
      });
    }
  }

  // Also parse markdown links as fallback in case HTML structure changes
  const mdRegex = /\*\*([^*]+)\*\*\]\((https:\/\/in\.bookmyshow\.com\/movies\/[^)]+\/(ET\d+))\)/gi;
  while ((match = mdRegex.exec(markdown)) !== null) {
    const title = match[1].trim();
    const url = match[2];
    const eventCode = match[3].toUpperCase();
    if (!movieMap.has(eventCode)) {
      movieMap.set(eventCode, {
        event_code: eventCode,
        title,
        slug_title: "",
        raw_text: title,
        censor: null,
        poster_url: null,
        url,
        isRegionalUrl: /\/movies\/[^/]+\/[^/]+\/ET\d+/i.test(url)
      });
    }
  }

  return Array.from(movieMap.values());
}

/**
 * Fetches regions via bms_regions (cached for 6 hours).
 */
async function getRegions() {
  const cacheKey = "bms_regions";
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, cached: true };

  const result = await runWireAction("bms_regions", {});
  const payload = result?.data?.data || {};
  const data = {
    default_city: DEFAULT_CITY,
    top_cities: payload.top_cities || [DEFAULT_CITY],
    other_cities: payload.other_cities || []
  };

  setCached(cacheKey, data, 6 * 60 * 60 * 1000);
  return { ...data, cached: false };
}

/**
 * Discovers BookMyShow home sections (via bms_discover_home) AND live movie listings
 * with event codes (via Anakin url-scraper on BookMyShow's regional movies explore page).
 */
async function discoverCityMovies({
  region_code = DEFAULT_CITY.code,
  region_slug = DEFAULT_CITY.slug,
  lat = DEFAULT_CITY.lat,
  lon = DEFAULT_CITY.lng
} = {}) {
  const code = String(region_code || DEFAULT_CITY.code).toUpperCase();
  const slug = String(region_slug || DEFAULT_CITY.slug).toLowerCase();
  const cacheKey = `bms_discover_${code}_${slug}`;
  const cached = getCached(cacheKey);
  if (cached) return { ...cached, cached: true };

  const exploreUrl = `https://in.bookmyshow.com/explore/movies-${slug}`;

  // Run bms_discover_home and url-scraper in parallel
  const [homeRes, scrapeRes] = await Promise.allSettled([
    runWireAction("bms_discover_home", {
      region_code: code,
      region_slug: slug,
      lat: String(lat || DEFAULT_CITY.lat),
      lon: String(lon || DEFAULT_CITY.lng)
    }),
    runUrlScraper(exploreUrl)
  ]);

  const homeData =
    homeRes.status === "fulfilled"
      ? homeRes.value?.data?.data || null
      : null;

  const scrapeData =
    scrapeRes.status === "fulfilled" ? scrapeRes.value : null;

  const movies = scrapeData
    ? extractBookMyShowMoviesFromHtml(scrapeData.html || "", scrapeData.markdown || "")
    : [];

  // Prefer regional URLs first, deduplicate by normalized title keeping regional ET code as primary
  movies.sort((a, b) => Number(b.isRegionalUrl) - Number(a.isRegionalUrl));

  const payload = {
    region_code: code,
    region_slug: slug,
    home_sections: homeData?.listings || [],
    movies,
    movie_count: movies.length,
    source: {
      wire_action: "bms_discover_home",
      wire_status: homeRes.status,
      scraper_url: exploreUrl,
      scraper_status: scrapeRes.status
    }
  };

  if (movies.length > 0) {
    setCached(cacheKey, payload, 15 * 60 * 1000);
  }

  return { ...payload, cached: false };
}

module.exports = {
  DEFAULT_CITY,
  getCached,
  setCached,
  getTodayISTDateCode,
  runWireAction,
  runUrlScraper,
  runAnakinSearch,
  extractBookMyShowMoviesFromHtml,
  getRegions,
  discoverCityMovies
};
