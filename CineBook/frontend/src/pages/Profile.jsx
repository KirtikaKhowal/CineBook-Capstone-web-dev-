import React, { useState, useEffect } from 'react';
import './Profile.css';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Edit2, LogOut, Ticket, Calendar, Clock, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookings, auth } from '../api';
import { tmdb } from '../api';

function BookingCard({ booking }) {
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    if (!confirm('Cancel this booking?')) return;
    setCancelling(true);
    try {
      await bookings.cancel(booking._id);
      window.location.reload();
    } catch {
      alert('Failed to cancel. Please try again.');
    }
    setCancelling(false);
  };

  const poster = booking.posterPath ? tmdb.poster(booking.posterPath, 'w92') : null;

  return (
    <div className={`booking-history-card ${booking.status === 'CANCELLED' ? 'cancelled' : ''}`}>
      <div className="bhc-left">
        {poster && <img src={poster} alt={booking.movieTitle} className="bhc-poster" />}
        <div className="bhc-info">
          <h3 className="bhc-movie">{booking.movieTitle}</h3>
          <div className="bhc-venue">
            <MapPin size={12} /> {booking.venueName}
          </div>
          <div className="bhc-meta-row">
            <span><Calendar size={11} /> {booking.showDate}</span>
            <span><Clock size={11} /> {booking.showTime}</span>
          </div>
          <div className="bhc-seats">
            Seats: {booking.seats.map(s => s.seatId).join(', ')}
          </div>
          <div className="bhc-ref">Ref: {booking.bookingReference}</div>
        </div>
      </div>

      <div className="bhc-right">
        <div className="bhc-amount">₹{booking.totalAmount}</div>
        <span className={`bhc-status ${booking.status === 'CANCELLED' ? 'cancelled' : 'confirmed'}`}>
          {booking.status}
        </span>
        {booking.status === 'CONFIRMED' && (
          <button
            className="btn btn-outline bhc-cancel-btn"
            onClick={handleCancel}
            disabled={cancelling}
          >
            {cancelling ? '…' : 'Cancel'}
          </button>
        )}
        <div className="bhc-demo">⚠️ Demo</div>
      </div>
    </div>
  );
}

export function Profile() {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  if (!user) {
    navigate('/login');
    return null;
  }

  const handleSaveName = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setSaveError('');
    try {
      const data = await auth.updateProfile({ name: name.trim() });
      updateUser(data.user);
      setEditing(false);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to update');
    }
    setSaving(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="profile-page">
      <div className="page-container">
        <h1 className="profile-heading">My Account</h1>

        <div className="profile-grid">
          {/* Profile card */}
          <div className="profile-card">
            <div className="profile-avatar-wrap">
              <div className="profile-avatar">{user.name?.charAt(0).toUpperCase()}</div>
            </div>

            {editing ? (
              <div className="profile-edit-form">
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="profile-name-input"
                  autoFocus
                />
                {saveError && <div className="auth-error" style={{ fontSize: 12, marginTop: 8 }}>{saveError}</div>}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className="btn btn-primary" onClick={handleSaveName} disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  <button className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div className="profile-name">{user.name}</div>
                <div className="profile-email"><Mail size={14} /> {user.email}</div>
                <button className="btn btn-outline profile-edit-btn" onClick={() => { setEditing(true); setName(user.name); }}>
                  <Edit2 size={14} /> Edit Name
                </button>
              </>
            )}

            <button className="btn btn-ghost profile-logout-btn" onClick={handleLogout}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>

          {/* Bookings */}
          <div className="profile-bookings">
            <h2 className="section-title">
              <Ticket size={18} /> My Bookings
            </h2>
            <MyBookings />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MyBookings() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    bookings.myBookings()
      .then(data => setItems(data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔐</div>
        <h3>Sign in to view bookings</h3>
        <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate('/login')}>
          Sign In
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="booking-loading" style={{ padding: 48 }}>
        <div className="spinner" />
        <p>Loading your bookings…</p>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🎟</div>
        <h3>No Bookings Yet</h3>
        <p>Book your first movie ticket to see it here.</p>
        <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate('/')}>
          Explore Movies
        </button>
      </div>
    );
  }

  return (
    <div className="bookings-list fade-in">
      {items.map(b => <BookingCard key={b._id} booking={b} />)}
    </div>
  );
}
