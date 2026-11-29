const ROMAN_MAP = {
  "1": "i",
  "2": "ii",
  "3": "iii",
  "4": "iv",
  "5": "v",
  "6": "vi",
  "7": "vii",
  "8": "viii",
  "9": "ix",
  "10": "x"
};

const REVERSE_ROMAN_MAP = Object.fromEntries(
  Object.entries(ROMAN_MAP).map(([num, rom]) => [rom, num])
);

const STOP_WORDS = new Set(["the", "a", "an", "of", "and", "in", "on", "at", "to"]);

/**
 * Normalizes movie titles across TMDB and BookMyShow conventions:
 * - strips diacritics, language/format suffixes like (Hindi), (3D), (IMAX)
 * - unifies & -> and, removes punctuation/hyphens
 * - converts standalone Roman numerals to Arabic digits
 */
function normalizeTitle(raw = "") {
  let text = String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  // Remove parenthetical tags like (2026), (Hindi), (3D), (IMAX)
  text = text.replace(/\([^)]*\)/g, " ");
  // Unify ampersands and apostrophes
  text = text.replace(/&/g, " and ").replace(/['’`]/g, "");
  // Replace punctuation and hyphens with spaces
  text = text.replace(/[^a-z0-9\s]/g, " ");

  const tokens = text
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => REVERSE_ROMAN_MAP[tok] || tok);

  return tokens.join(" ").trim();
}

/**
 * Strips subtitle after colon/dash (e.g. "Ramayana: Rise of a Legend" -> "Ramayana")
 */
function extractBaseTitle(raw = "") {
  const splitIdx = String(raw || "").search(/[:\-–—]/);
  if (splitIdx > 2) {
    return normalizeTitle(String(raw).slice(0, splitIdx));
  }
  return normalizeTitle(raw);
}

function getTokens(normalized) {
  return normalized.split(/\s+/).filter(Boolean);
}

function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function stringSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshteinDistance(a, b) / maxLen;
}

/**
 * Scores how closely a TMDB movie title matches a BookMyShow candidate title.
 */
function scoreTitleMatch(tmdbTitles, bmsCandidate) {
  const candidateForms = [
    bmsCandidate.title,
    bmsCandidate.slug_title
  ].filter(Boolean);

  let bestScore = 0;
  let bestReason = "none";

  for (const tmdbRaw of tmdbTitles.filter(Boolean)) {
    const tmdbNorm = normalizeTitle(tmdbRaw);
    const tmdbBase = extractBaseTitle(tmdbRaw);
    const tmdbCompact = tmdbNorm.replace(/\s+/g, "");
    const tmdbTokens = getTokens(tmdbNorm);
    const tmdbCoreTokens = tmdbTokens.filter((t) => !STOP_WORDS.has(t));

    for (const bmsRaw of candidateForms) {
      const bmsNorm = normalizeTitle(bmsRaw);
      const bmsBase = extractBaseTitle(bmsRaw);
      const bmsCompact = bmsNorm.replace(/\s+/g, "");
      const bmsTokens = getTokens(bmsNorm);
      const bmsCoreTokens = bmsTokens.filter((t) => !STOP_WORDS.has(t));

      if (!tmdbNorm || !bmsNorm) continue;

      // 1. Exact normalized or compact match (handles "Focker In-Law" vs "Focker-In-Law")
      if (tmdbNorm === bmsNorm || tmdbCompact === bmsCompact) {
        return { score: 1.0, reason: "exact_normalized" };
      }

      // 2. Base title match (handles "Ramayana: Rise of a Legend" vs "Ramayana")
      if (tmdbBase && bmsBase && (tmdbBase === bmsNorm || bmsBase === tmdbNorm || tmdbBase === bmsBase)) {
        const minLen = Math.min(tmdbBase.length, bmsBase.length);
        if (minLen >= 4) {
          const score = 0.92;
          if (score > bestScore) {
            bestScore = score;
            bestReason = "base_title_match";
          }
        }
      }

      // 3. Token containment (e.g., all BMS tokens appear in TMDB title or vice versa)
      const smaller = bmsCoreTokens.length <= tmdbCoreTokens.length ? bmsCoreTokens : tmdbCoreTokens;
      const largerSet = new Set(bmsCoreTokens.length <= tmdbCoreTokens.length ? tmdbCoreTokens : bmsCoreTokens);
      if (smaller.length > 0 && smaller.every((t) => largerSet.has(t))) {
        const ratio = smaller.length / largerSet.size;
        const score = 0.78 + ratio * 0.16;
        if (score > bestScore) {
          bestScore = score;
          bestReason = "token_containment";
        }
      }

      // 4. Token Jaccard + Levenshtein blend
      const union = new Set([...tmdbTokens, ...bmsTokens]);
      const intersectionCount = tmdbTokens.filter((t) => bmsTokens.includes(t)).length;
      const jaccard = union.size > 0 ? intersectionCount / union.size : 0;
      const lev = stringSimilarity(tmdbNorm, bmsNorm);
      const blended = jaccard * 0.55 + lev * 0.45;

      if (blended > bestScore) {
        bestScore = blended;
        bestReason = "fuzzy_similarity";
      }
    }
  }

  return {
    score: Number(bestScore.toFixed(3)),
    reason: bestReason
  };
}

/**
 * Finds the best BookMyShow candidate(s) for a TMDB movie.
 */
function findBestBookMyShowMatch({ title, original_title }, bmsMovies = [], threshold = 0.72) {
  const tmdbTitles = Array.from(new Set([title, original_title].filter(Boolean)));
  if (tmdbTitles.length === 0 || !Array.isArray(bmsMovies) || bmsMovies.length === 0) {
    return { matched: false, best: null, candidates: [] };
  }

  const scored = bmsMovies
    .map((movie) => {
      const { score, reason } = scoreTitleMatch(tmdbTitles, movie);
      return { ...movie, confidence: score, match_reason: reason };
    })
    .sort((a, b) => {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      return Number(Boolean(b.isRegionalUrl)) - Number(Boolean(a.isRegionalUrl));
    });

  const best = scored[0] || null;
  const matched = Boolean(best && best.confidence >= threshold);

  return {
    matched,
    best: matched ? best : null,
    candidates: scored.slice(0, 5)
  };
}

module.exports = {
  normalizeTitle,
  extractBaseTitle,
  scoreTitleMatch,
  findBestBookMyShowMatch
};
