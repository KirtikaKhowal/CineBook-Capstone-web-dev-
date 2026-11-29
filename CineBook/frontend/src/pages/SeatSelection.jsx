import React, { useState, useEffect, useMemo } from 'react';
import './SeatSelection.css';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Ticket, Info } from 'lucide-react';
import { bookings } from '../api';
import { tmdb } from '../api';

// ── Seat layout generator ────────────────────────────────────────────────────
function buildLayout(categories) {
  // Map price categories from BMS show to seat sections.
  // If categories are available from real BMS data, use them; otherwise use defaults.
  const DEFAULT_CATEGORIES = [
    { id: 'recliner', name: 'RECLINER', price: 600, rows: ['A', 'B'], seatsPerRow: 8, color: '#7c3aed', label: 'Recliner' },
    { id: 'gold',     name: 'GOLD',     price: 400, rows: ['C', 'D', 'E'], seatsPerRow: 12, color: '#d97706', label: 'Gold' },
    { id: 'classic',  name: 'CLASSIC',  price: 250, rows: ['F', 'G', 'H', 'I', 'J'], seatsPerRow: 14, color: '#3b82f6', label: 'Classic' },
  ];

  let sections;
  if (categories && categories.length > 0) {
    const sorted = [...categories].sort((a, b) => b.price - a.price);
    const colorPalette = ['#7c3aed', '#d97706', '#3b82f6', '#059669'];
    const rowAlpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let rowIdx = 0;
    sections = sorted.map((cat, i) => {
      const numRows = Math.max(2, Math.min(6, Math.ceil(10 / sorted.length)));
      const rows = Array.from({ length: numRows }, (_, j) => rowAlpha[rowIdx + j]).filter(Boolean);
      rowIdx += numRows;
      return {
        id: cat.price_code || `cat_${i}`,
        name: cat.price_desc || cat.price_code,
        price: cat.price,
        rows,
        seatsPerRow: 12,
        color: colorPalette[i % colorPalette.length],
        label: cat.price_desc || cat.price_code,
      };
    });
  } else {
    sections = DEFAULT_CATEGORIES;
  }

  // Build seats for each section
  const all = [];
  for (const section of sections) {
    for (const row of section.rows) {
      for (let n = 1; n <= section.seatsPerRow; n++) {
        const aisle = section.seatsPerRow > 10 && n === Math.ceil(section.seatsPerRow / 2) + 1;
        all.push({
          id: `${row}${n}`,
          row,
          number: n,
          category: section.name,
          categoryId: section.id,
          price: section.price,
          color: section.color,
          label: section.label,
          aisle,
        });
      }
    }
  }

  return { sections, seats: all };
}

// Pre-randomize occupied seats (demo only) — stable per sessionId
function getDemoOccupied(sessionId, seats, occupancyRate = 0.3) {
  const hash = String(sessionId).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const rng = (seed) => {
    let x = Math.sin(seed + hash) * 10000;
    return x - Math.floor(x);
  };
  return seats
    .filter((_, i) => rng(i) < occupancyRate)
    .map(s => s.id);
}

// ─────────────────────────────────────────────────────────────────────────────
export default function SeatSelection() {
  const { id: sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state || {};
  const { movie, venue, show, regionCode, cityName } = state;

  const [selectedSeats, setSelectedSeats] = useState([]);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const [dbOccupied, setDbOccupied] = useState([]);
  const [booking, setBooking] = useState(false);
  const [booked, setBooked] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [error, setError] = useState('');

  const { sections, seats } = useMemo(
    () => buildLayout(show?.categories || []),
    [show?.categories?.length]
  );

  // Load occupied seats from CineBook DB (real duplicate prevention)
  useEffect(() => {
    if (!sessionId || !show?.date) return;
    bookings.occupiedSeats({
      sessionId,
      showDate: show.date,
      venueCode: venue?.code,
      regionCode,
    }).then(d => {
      setDbOccupied(d.occupiedSeats || []);
    }).catch(() => {});
  }, [sessionId]);

  // Demo occupied seats (clearly labelled)
  const demoOccupied = useMemo(
    () => getDemoOccupied(sessionId, seats, 0.28),
    [sessionId, seats.length]
  );

  const allOccupied = useMemo(
    () => new Set([...demoOccupied, ...dbOccupied]),
    [demoOccupied, dbOccupied]
  );

  const toggleSeat = (seat) => {
    if (allOccupied.has(seat.id)) return;
    setSelectedSeats(prev => {
      if (prev.find(s => s.id === seat.id)) {
        return prev.filter(s => s.id !== seat.id);
      }
      if (prev.length >= 10) return prev; // max 10
      return [...prev, seat];
    });
  };

  const subtotal = selectedSeats.reduce((s, seat) => s + seat.price, 0);
  const convenienceFee = Math.round(subtotal * 0.08 + selectedSeats.length * 15);
  const total = subtotal + convenienceFee;

  const handleProceed = async () => {
    if (!selectedSeats.length) return;
    setBooking(true);
    setError('');
    try {
      const result = await bookings.create({
        tmdbMovieId: String(movie?.tmdbId || ''),
        movieTitle: movie?.title || 'Unknown',
        posterPath: movie?.posterPath || '',
        eventCode: movie?.eventCode || '',
        regionCode: regionCode || 'NCR',
        cityName: cityName || 'Delhi-NCR',
        venueCode: venue?.code || '',
        venueName: venue?.name || '',
        venueLocation: venue?.location || '',
        showDate: show?.date || '',
        showTime: show?.time || '',
        sessionId: String(sessionId),
        screenAttr: show?.screenAttr || '',
        seats: selectedSeats.map(s => ({
          seatId: s.id,
          row: s.row,
          number: s.number,
          category: s.label,
          price: s.price,
        })),
      });
      setBookingResult(result.booking);
      setBooked(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed. Please try again.';
      setError(msg);
    }
    setBooking(false);
  };

  if (booked && bookingResult) {
    return <BookingConfirmation booking={bookingResult} movie={movie} venue={venue} show={show} onHome={() => navigate('/')} onMyBookings={() => navigate('/bookings')} />;
  }

  if (!show || !venue || !movie) {
    return (
      <div className="seat-page">
        <div className="page-container">
          <div className="empty-state" style={{ marginTop: 80 }}>
            <div className="empty-icon">🎭</div>
            <h3>Show details not found</h3>
            <p>Please go back and select a show first.</p>
            <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate(-1)}>
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Group seats by row for rendering
  const rowMap = {};
  for (const seat of seats) {
    if (!rowMap[seat.row]) rowMap[seat.row] = [];
    rowMap[seat.row].push(seat);
  }

  const selectedIds = new Set(selectedSeats.map(s => s.id));

  return (
    <div className="seat-page">
      <div className="seat-page-inner">
        {/* Left — seat map */}
        <div className="seat-map-panel">
          <button className="seat-back-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back
          </button>

          {/* Show info */}
          <div className="seat-show-info">
            <h2 className="seat-movie-title">{movie.title}</h2>
            <p className="seat-show-meta">
              {venue.name} &nbsp;·&nbsp; {show.time} &nbsp;·&nbsp;
              {show.screenAttr && <><strong>{show.screenAttr}</strong>&nbsp;·&nbsp;</>}
              {show.date}
            </p>
          </div>

          {/* Screen */}
          <div className="screen-container">
            <div className="screen-arc" />
            <div className="screen-label">SCREEN</div>
          </div>

          {/* Legend */}
          <div className="seat-legend">
            <div className="legend-item"><span className="legend-box available" />Available</div>
            <div className="legend-item"><span className="legend-box selected" />Selected</div>
            <div className="legend-item"><span className="legend-box occupied" />Occupied</div>
          </div>

          {/* Category sections */}
          {sections.map(section => {
            const sectionRows = section.rows.filter(r => rowMap[r]);
            if (!sectionRows.length) return null;
            return (
              <div key={section.id} className="seat-section">
                <div className="seat-section-label" style={{ color: section.color }}>
                  {section.label} — ₹{section.price}
                </div>
                {sectionRows.map(rowKey => (
                  <div key={rowKey} className="seat-row">
                    <span className="row-label">{rowKey}</span>
                    <div className="seats-in-row">
                      {rowMap[rowKey].map(seat => {
                        const isOccupied = allOccupied.has(seat.id);
                        const isSelected = selectedIds.has(seat.id);
                        return (
                          <React.Fragment key={seat.id}>
                            {seat.aisle && <span className="aisle-gap" />}
                            <button
                              className={`seat-btn ${isOccupied ? 'occupied' : ''} ${isSelected ? 'selected' : ''}`}
                              style={isSelected ? { background: '#22c55e', borderColor: '#22c55e' } : (isOccupied ? {} : { borderColor: section.color + '55' })}
                              onClick={() => !isOccupied && toggleSeat(seat)}
                              disabled={isOccupied}
                              title={`${seat.id} · ${section.label} · ₹${seat.price}${isOccupied ? ' (Occupied)' : ''}`}
                            >
                              {seat.number}
                            </button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                    <span className="row-label">{rowKey}</span>
                  </div>
                ))}
              </div>
            );
          })}

          <div className="demo-notice">
            <Info size={12} /> Demo seat layout. Occupied seats are simulated. Bookings are stored in CineBook's own database.
          </div>
        </div>

        {/* Right — Summary */}
        <div className="booking-summary-panel">
          <div className="summary-card">
            <h3 className="summary-title">Booking Summary</h3>

            {/* Movie */}
            <div className="summary-movie">
              {movie.posterPath && (
                <img src={tmdb.poster(movie.posterPath, 'w92')} alt={movie.title} className="summary-poster" />
              )}
              <div>
                <div className="summary-movie-title">{movie.title}</div>
                <div className="summary-venue">{venue.name}</div>
                <div className="summary-meta">{show.time} · {show.date}</div>
                {show.screenAttr && <div className="summary-screen">{show.screenAttr}</div>}
              </div>
            </div>

            <div className="summary-divider" />

            {/* Selected seats */}
            <div className="summary-seats-section">
              <div className="summary-row">
                <span>Seats</span>
                <span>{selectedSeats.length > 0 ? selectedSeats.map(s => s.id).join(', ') : '—'}</span>
              </div>
              {selectedSeats.length > 0 && (
                <>
                  {/* Per-category breakdown */}
                  {sections.map(cat => {
                    const catSeats = selectedSeats.filter(s => s.categoryId === cat.id || s.label === cat.label);
                    if (!catSeats.length) return null;
                    return (
                      <div className="summary-row sub" key={cat.id}>
                        <span>{cat.label} × {catSeats.length}</span>
                        <span>₹{catSeats.reduce((s, x) => s + x.price, 0)}</span>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            <div className="summary-divider" />

            <div className="summary-row">
              <span>Subtotal</span>
              <span>₹{subtotal}</span>
            </div>
            <div className="summary-row">
              <span>Convenience Fee</span>
              <span>₹{convenienceFee}</span>
            </div>

            <div className="summary-divider" />

            <div className="summary-row total">
              <span>Total Amount</span>
              <span>₹{total}</span>
            </div>

            {error && (
              <div className="summary-error">{error}</div>
            )}

            <button
              className="btn btn-primary summary-proceed-btn"
              onClick={handleProceed}
              disabled={!selectedSeats.length || booking}
            >
              {booking ? (
                <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Processing…</>
              ) : (
                <><Ticket size={16} /> Confirm Booking {selectedSeats.length > 0 ? `(${selectedSeats.length})` : ''}</>
              )}
            </button>

            <p className="summary-demo-label">
              ⚠️ Demo checkout — no real payment or ticket issued
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Confirmation ─────────────────────────────────────────────────────────────
function BookingConfirmation({ booking, movie, venue, show, onHome, onMyBookings }) {
  return (
    <div className="confirmation-page">
      <div className="confirmation-card scale-in">
        <div className="confirmation-icon">🎉</div>
        <h2>Demo Booking Confirmed!</h2>
        <div className="confirmation-ref">Ref: {booking.bookingReference}</div>

        <div className="confirmation-details">
          <div className="conf-row"><span>Movie</span><strong>{booking.movieTitle}</strong></div>
          <div className="conf-row"><span>Theatre</span><strong>{booking.venueName}</strong></div>
          <div className="conf-row"><span>Date</span><strong>{booking.showDate}</strong></div>
          <div className="conf-row"><span>Time</span><strong>{booking.showTime}</strong></div>
          <div className="conf-row"><span>Seats</span><strong>{booking.seats.map(s => s.seatId).join(', ')}</strong></div>
          <div className="conf-row"><span>Total</span><strong>₹{booking.totalAmount}</strong></div>
        </div>

        <div className="confirmation-notice">
          ⚠️ This is a demo booking. No real ticket has been issued. No payment was processed.
        </div>

        <div className="confirmation-actions">
          <button className="btn btn-primary" onClick={onMyBookings}>
            <Ticket size={16} /> My Bookings
          </button>
          <button className="btn btn-outline" onClick={onHome}>Back to Home</button>
        </div>
      </div>
    </div>
  );
}
