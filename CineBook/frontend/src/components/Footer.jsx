import React from 'react';
import './Footer.css';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner page-container">
        <div className="footer-brand">
          <div className="footer-logo">
            <span className="logo-cine">Cine</span>
            <span className="logo-book">Book</span>
          </div>
          <p className="footer-tagline">
            Your premium movie ticket booking platform. Discover, explore, and book tickets for the latest movies at theatres near you.
          </p>
          <div className="footer-disclaimer">
            <p>
              🎬 Movie data provided by{' '}
              <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>.
              Showtimes &amp; theatre data via{' '}
              <a href="https://in.bookmyshow.com" target="_blank" rel="noopener noreferrer">BookMyShow</a>{' '}
              through Anakin Wire API.
            </p>
            <p style={{ marginTop: 6 }}>
              ⚠️ Seat selection is a demo UI. Bookings are stored in CineBook's own database and do not represent actual BookMyShow reservations.
            </p>
          </div>
        </div>

        <div className="footer-links">
          <div className="footer-col">
            <h4>Explore</h4>
            <Link to="/">Home</Link>
            <Link to="/?tab=now-playing">Now Showing</Link>
            <Link to="/?tab=trending">Trending</Link>
            <Link to="/?tab=upcoming">Coming Soon</Link>
          </div>
          <div className="footer-col">
            <h4>Account</h4>
            <Link to="/login">Sign In</Link>
            <Link to="/signup">Sign Up</Link>
            <Link to="/profile">My Profile</Link>
            <Link to="/bookings">My Bookings</Link>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="page-container">
          <p>© {new Date().getFullYear()} CineBook. Built as a capstone project.</p>
        </div>
      </div>
    </footer>
  );
}
