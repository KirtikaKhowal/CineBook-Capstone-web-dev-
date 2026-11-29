import React, { useState } from 'react';
import './Navbar.css';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ChevronDown, User, LogOut, Ticket, X, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import CityModal from './CityModal';

export default function Navbar({ onSearch }) {
  const { user, logout } = useAuth();
  const { city } = useCity();
  const navigate = useNavigate();
  const [searchVal, setSearchVal] = useState('');
  const [showCityModal, setShowCityModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchVal.trim();
    if (!q) return;
    navigate(`/?q=${encodeURIComponent(q)}`);
    if (onSearch) onSearch(q);
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
    navigate('/');
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar-inner">
          {/* Logo */}
          <Link to="/" className="navbar-logo">
            <span className="logo-cine">Cine</span>
            <span className="logo-book">Book</span>
          </Link>

          {/* City Selector */}
          <button className="city-btn" onClick={() => setShowCityModal(true)}>
            <span className="city-dot" />
            <span className="city-name">{city.name}</span>
            <ChevronDown size={14} />
          </button>

          {/* Search */}
          <form className="search-form" onSubmit={handleSearch}>
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search movies, theatres..."
              value={searchVal}
              onChange={e => setSearchVal(e.target.value)}
              className="search-input"
            />
            {searchVal && (
              <button type="button" className="search-clear" onClick={() => setSearchVal('')}>
                <X size={14} />
              </button>
            )}
          </form>

          {/* Auth */}
          <div className="navbar-actions">
            {user ? (
              <div className="user-menu-wrapper">
                <button
                  className="user-btn"
                  onClick={() => setShowUserMenu(p => !p)}
                >
                  <div className="user-avatar">
                    {user.name?.charAt(0).toUpperCase()}
                  </div>
                  <span className="user-name">{user.name.split(' ')[0]}</span>
                  <ChevronDown size={14} />
                </button>
                {showUserMenu && (
                  <div className="user-dropdown">
                    <div className="user-dropdown-header">
                      <div className="user-avatar lg">{user.name?.charAt(0).toUpperCase()}</div>
                      <div>
                        <div className="user-dropdown-name">{user.name}</div>
                        <div className="user-dropdown-email">{user.email}</div>
                      </div>
                    </div>
                    <div className="user-dropdown-divider" />
                    <Link to="/profile" className="user-dropdown-item" onClick={() => setShowUserMenu(false)}>
                      <User size={15} /> My Profile
                    </Link>
                    <Link to="/bookings" className="user-dropdown-item" onClick={() => setShowUserMenu(false)}>
                      <Ticket size={15} /> My Bookings
                    </Link>
                    <div className="user-dropdown-divider" />
                    <button className="user-dropdown-item danger" onClick={handleLogout}>
                      <LogOut size={15} /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn btn-primary login-btn">
                Sign In
              </Link>
            )}

            {/* Mobile hamburger */}
            <button className="mobile-menu-btn" onClick={() => setMobileOpen(p => !p)}>
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile search */}
        {mobileOpen && (
          <div className="mobile-search-panel">
            <form className="search-form mobile" onSubmit={handleSearch}>
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search movies..."
                value={searchVal}
                onChange={e => setSearchVal(e.target.value)}
                className="search-input"
                autoFocus
              />
            </form>
          </div>
        )}
      </nav>

      {showCityModal && <CityModal onClose={() => setShowCityModal(false)} />}
      {showUserMenu && <div className="overlay" onClick={() => setShowUserMenu(false)} />}
    </>
  );
}
