import axios from 'axios';

const BASE = `${import.meta.env.VITE_API_URL}/api`;
const TMDB_IMAGE = 'https://image.tmdb.org/t/p';

function getToken() {
  return localStorage.getItem('cinebook_token');
}

function authHeaders() {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

const api = axios.create({ baseURL: BASE, timeout: 60000 });

api.interceptors.request.use((config) => {
  const t = getToken();
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

// ─── TMDB ──────────────────────────────────────────────────────────────────
export const tmdb = {
  trending:   (page = 1) => api.get(`/tmdb/trending?page=${page}`).then(r => r.data),
  popular:    (page = 1) => api.get(`/tmdb/popular?page=${page}`).then(r => r.data),
  nowPlaying: (page = 1) => api.get(`/tmdb/now-playing?page=${page}`).then(r => r.data),
  upcoming:   (page = 1) => api.get(`/tmdb/upcoming?page=${page}`).then(r => r.data),
  search:     (q, page = 1) => api.get(`/tmdb/search?q=${encodeURIComponent(q)}&page=${page}`).then(r => r.data),
  details:    (id) => api.get(`/tmdb/${id}`).then(r => r.data),
  poster:     (path, size = 'w500') => path ? `${TMDB_IMAGE}/${size}${path}` : null,
  backdrop:   (path, size = 'original') => path ? `${TMDB_IMAGE}/${size}${path}` : null,
};

// ─── ANAKIN / BMS ──────────────────────────────────────────────────────────
export const bms = {
  regions: () => api.get('/anakin/regions').then(r => r.data),

  discover: ({ region_code, region_slug, lat, lon }) =>
    api.post('/anakin/discover', { region_code, region_slug, lat, lon }).then(r => r.data),

  matchMovie: ({ title, original_title, region_code, region_slug }) =>
    api.post('/anakin/match-movie', { title, original_title, region_code, region_slug }).then(r => r.data),

  movieDetails: (eventCode, region_code = 'NCR') =>
    api.get(`/anakin/movie-details/${eventCode}?region_code=${region_code}`).then(r => r.data),

  showtimes: ({ event_code, movie_title, original_title, region_code, region_slug, date_code }) =>
    api.post('/anakin/showtimes', { event_code, movie_title, original_title, region_code, region_slug, date_code }).then(r => r.data),
};

// ─── AUTH ──────────────────────────────────────────────────────────────────
export const auth = {
  signup: (data) => api.post('/auth/signup', data).then(r => r.data),

  login: (data) => api.post('/auth/login', data).then(r => r.data),

  firebaseLogin: (data) =>
    api.post('/auth/firebase-login', data).then(r => r.data),

  profile: () => api.get('/auth/profile').then(r => r.data),

  updateProfile: (data) =>
    api.put('/auth/profile', data).then(r => r.data),
};

// ─── BOOKINGS ──────────────────────────────────────────────────────────────
export const bookings = {
  create: (data) => api.post('/bookings', data).then(r => r.data),
  myBookings: () => api.get('/bookings/my').then(r => r.data),
  getOne: (id) => api.get(`/bookings/${id}`).then(r => r.data),
  cancel: (id) => api.patch(`/bookings/${id}/cancel`).then(r => r.data),
  occupiedSeats: ({ showKey, sessionId, showDate, venueCode, regionCode }) =>
    api.get('/bookings/occupied', { params: { showKey, sessionId, showDate, venueCode, regionCode } }).then(r => r.data),
};

export default api;
