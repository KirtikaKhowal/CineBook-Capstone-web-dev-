import React, { useState, useEffect, useCallback } from 'react';
import './Booking.css';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Clock, CalendarDays, AlertCircle,
  ChevronRight, Tv2, Tag, Info, Loader2
} from 'lucide-react';
import { tmdb, bms } from '../api';
import { useCity } from '../context/CityContext';
import { useAuth } from '../context/AuthContext';

function getTodayDates(count = 7) {
  const result = [];
  const tz = 'Asia/Kolkata';
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: tz }));
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dayName = d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: tz });
    const displayDate = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: tz });
    result.push({
      code: `${yyyy}${mm}${dd}`,
      label: i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : dayName),
      sub: displayDate,
    });
  }
  return result;
}

function AvailabilityDot({ value }) {
  const v = String(value || '');
  let color = '#22c55e';
  let label = 'Available';
  if (v === '0') { color = '#ef4444'; label = 'Sold Out'; }
  else if (v === '1') { color = '#f59e0b'; label = 'Filling Fast'; }
  return (
    <span
      className="availability-dot"
      style={{ background: color }}
      title={label}
    />
  );
}

export default function Booking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { city } = useCity();
  const { user } = useAuth();

  const passedState = location.state || {};
  const [movie, setMovie] = useState(null);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [matchStatus, setMatchStatus] = useState(null); // null | 'matching' | 'matched' | 'unmatched' | 'error'
  const [eventCode, setEventCode] = useState(null);
  const [matchInfo, setMatchInfo] = useState(null);
  const [error, setError] = useState('');

  const dates = getTodayDates(7);
  const [selectedDate, setSelectedDate] = useState(dates[0].code);

  // Fetch movie if not passed via state
  useEffect(() => {
    if (passedState.title) {
      setMovie({
        id,
        title: passedState.title,
        original_title: passedState.original_title,
        poster_path: passedState.poster_path,
        backdrop_path: passedState.backdrop_path,
        vote_average: passedState.vote_average,
        release_date: passedState.release_date,
        runtime: passedState.runtime,
        genres: passedState.genres || [],
      });
    } else {
      tmdb.details(id).then(setMovie).catch(() => setMovie(null));
    }
  }, [id]);

  // Automatic movie matching
  const matchMovie = useCallback(async (movieData) => {
    if (!movieData?.title) return;
    setMatchStatus('matching');
    setEventCode(null);
    setMatchInfo(null);
    setVenues([]);
    setError('');

    try {
      const result = await bms.matchMovie({
        title: movieData.title,
        original_title: movieData.original_title,
        region_code: city.code,
        region_slug: city.slug,
      });

      if (result.matched && result.event_code) {
        setEventCode(result.event_code);
        setMatchInfo(result);
        setMatchStatus('matched');
      } else {
        setMatchStatus('unmatched');
        setMatchInfo(result);
        setError(
          `"${movieData.title}" is not currently listed on BookMyShow for ${city.name}. ` +
          `It may not be playing or may not be available in this city.`
        );
      }
    } catch (err) {
      setMatchStatus('error');
      setError('Unable to reach BookMyShow at this time. Please try again.');
    }
  }, [city]);

  useEffect(() => {
    if (movie) matchMovie(movie);
  }, [movie?.id, city.code]);

  // Fetch showtimes
  const fetchShowtimes = useCallback(async (code, date) => {
    if (!code) return;
    setLoading(true);
    setVenues([]);
    setError('');

    try {
      const result = await bms.showtimes({
        event_code: code,
        region_code: city.code,
        region_slug: city.slug,
        date_code: date,
      });

      const showtimeData = result?.data?.data;
      if (showtimeData?.venues?.length > 0) {
        setVenues(showtimeData.venues);
      } else {
        setVenues([]);
        setError('No showtimes available for this date. Try another date.');
      }
    } catch (err) {
      setError('Failed to load showtimes. Please try again.');
    }
    setLoading(false);
  }, [city.code, city.slug]);

  useEffect(() => {
    if (eventCode && selectedDate) {
      fetchShowtimes(eventCode, selectedDate);
    }
  }, [eventCode, selectedDate]);

  const handleSelectShow = (venue, show) => {
    if (!user) {
      navigate('/login', {
        state: {
          from: `/booking/${id}`,
          message: 'Please sign in to book tickets.'
        }
      });
      return;
    }

    navigate(`/seats/${show.session_id}`, {
      state: {
        movie: {
          tmdbId: id,
          title: movie?.title,
          posterPath: movie?.poster_path,
          eventCode,
        },
        venue: {
          code: venue.code,
          name: venue.name,
          location: venue.sub_region,
        },
        show: {
          date: selectedDate,
          time: show.time,
          sessionId: show.session_id,
          screenAttr: show.screen_attr,
          availability: show.availability,
          categories: show.categories || [],
        },
        regionCode: city.code,
        cityName: city.name,
      }
    });
  };

  const posterUrl = movie?.poster_path
    ? tmdb.poster(movie.poster_path, 'w185')
    : null;

  return (
    <div className="booking-page">
      <div className="page-container">
        {/* Back */}
        <button className="booking-back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={17} /> Back
        </button>

        {/* Movie banner */}
        {movie && (
          <div className="booking-movie-banner">
            {posterUrl && <img src={posterUrl} alt={movie.title} className="booking-movie-poster" />}
            <div className="booking-movie-info">
              <h1 className="booking-movie-title">{movie.title}</h1>
              <div className="booking-movie-meta">
                {movie.vote_average > 0 && (
                  <span className="rating-badge">⭐ {movie.vote_average.toFixed(1)}/10</span>
                )}
                {movie.runtime && (
                  <span className="booking-meta-pill">
                    <Clock size={12} /> {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                  </span>
                )}
                {movie.release_date && (
                  <span className="booking-meta-pill">
                    <CalendarDays size={12} /> {movie.release_date.slice(0, 4)}
                  </span>
                )}
                {(movie.genres || []).slice(0, 2).map(g => (
                  <span key={typeof g === 'string' ? g : g.name} className="badge badge-red">
                    {typeof g === 'string' ? g : g.name}
                  </span>
                ))}
              </div>
              {/* Match info */}
              {matchStatus === 'matching' && (
                <div className="match-status matching">
                  <Loader2 size={14} className="spin-icon" />
                  Searching BookMyShow for "{movie.title}" in {city.name}…
                </div>
              )}
              {matchStatus === 'matched' && matchInfo && (
                <div className="match-status matched">
                  ✅ Matched with BookMyShow: <strong>{matchInfo.matched_title}</strong>
                  <span className="match-conf">{Math.round(matchInfo.confidence * 100)}% confidence</span>
                </div>
              )}
              {matchStatus === 'unmatched' && (
                <div className="match-status unmatched">
                  <AlertCircle size={14} /> Not found on BookMyShow in {city.name}
                </div>
              )}
              {matchStatus === 'error' && (
                <div className="match-status error">
                  <AlertCircle size={14} /> BookMyShow lookup failed
                </div>
              )}
            </div>
          </div>
        )}

        {/* Date selector */}
        <div className="date-selector">
          <h2 className="section-title">Select Date</h2>
          <div className="date-tabs">
            {dates.map(d => (
              <button
                key={d.code}
                className={`date-tab ${selectedDate === d.code ? 'active' : ''}`}
                onClick={() => setSelectedDate(d.code)}
                disabled={matchStatus !== 'matched'}
              >
                <span className="date-tab-label">{d.label}</span>
                <span className="date-tab-sub">{d.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Showtimes */}
        <div className="showtimes-section">
          <div className="section-header">
            <h2 className="section-title">Select Theatre & Show</h2>
            {venues.length > 0 && (
              <span className="text-muted" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {venues.length} venue{venues.length !== 1 ? 's' : ''} found
              </span>
            )}
          </div>

          {matchStatus === 'matching' && (
            <div className="booking-loading">
              <div className="spinner" />
              <p>Searching BookMyShow for showtimes…</p>
            </div>
          )}

          {(matchStatus === 'unmatched' || matchStatus === 'error') && error && (
            <div className="booking-error-box">
              <AlertCircle size={20} />
              <div>
                <p>{error}</p>
                {matchInfo?.candidates?.length > 0 && (
                  <details className="booking-candidates">
                    <summary>Close matches found on BookMyShow</summary>
                    <ul>
                      {matchInfo.candidates.map(c => (
                        <li key={c.event_code}>
                          {c.title} ({c.event_code}) — {Math.round(c.confidence * 100)}% match
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </div>
          )}

          {matchStatus === 'matched' && loading && (
            <div className="booking-loading">
              <div className="spinner" />
              <p>Loading showtimes for {dates.find(d => d.code === selectedDate)?.label}…</p>
            </div>
          )}

          {matchStatus === 'matched' && !loading && error && venues.length === 0 && (
            <div className="booking-info-box">
              <Info size={16} /> {error}
            </div>
          )}

          {venues.length > 0 && (
            <div className="venue-list fade-in">
              {venues.map(venue => (
                <div key={venue.code} className="venue-card">
                  <div className="venue-header">
                    <div>
                      <h3 className="venue-name">{venue.name}</h3>
                      <div className="venue-location">
                        <MapPin size={12} /> {venue.sub_region}
                      </div>
                    </div>
                  </div>

                  <div className="show-times-row">
                    {venue.showtimes?.map(show => (
                      <div key={show.session_id} className="show-slot-wrap">
                        <button
                          className={`show-slot ${show.availability === '0' ? 'sold-out' : ''}`}
                          onClick={() => show.availability !== '0' && handleSelectShow(venue, show)}
                          disabled={show.availability === '0'}
                        >
                          <span className="show-time">
                            <Clock size={12} /> {show.time}
                          </span>
                          {show.screen_attr && (
                            <span className="show-screen-attr">
                              <Tv2 size={10} /> {show.screen_attr}
                            </span>
                          )}
                          <AvailabilityDot value={show.availability} />
                        </button>

                        <div className="show-prices">
                          {show.categories?.slice(0, 3).map(cat => (
                            <span key={cat.price_code} className="show-price-chip">
                              {cat.price_desc} ₹{cat.price}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Disclaimer */}
        <div className="booking-disclaimer">
          <Info size={13} />
          Showtimes from BookMyShow via Anakin Wire API. Availability indicator shows general status and is not an exact seat count. Seat selection below is a CineBook demo and does not reserve actual BookMyShow tickets.
        </div>
      </div>
    </div>
  );
}
