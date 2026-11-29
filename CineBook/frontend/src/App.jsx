import React, { useEffect, useState } from 'react';

import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Navigate
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { useAuth } from './context/AuthContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';

import Home from './pages/Home';
import MovieDetails from './pages/MovieDetails';
import Booking from './pages/Booking';
import SeatSelection from './pages/SeatSelection';

import { Login, Signup } from './pages/Auth';
import { Profile, MyBookings } from './pages/Profile';

import './App.css';


/* CINEMATIC INTRO */

function SplashScreen({ onComplete }) {

  useEffect(() => {
    const timer = setTimeout(onComplete, 2600);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="splash-screen">

      <div className="splash-glow"></div>

      <div className="splash-content">

        <div className="splash-logo">
          CINE<span>BOOK</span>
        </div>

        <div className="splash-line"></div>

        <p className="splash-tagline">
          YOUR MOVIE. YOUR MOMENT.
        </p>

      </div>

      <div className="splash-bottom">
        EXPERIENCE CINEMA DIFFERENTLY
      </div>

    </div>
  );
}


/* PROTECTED ROUTE */

function ProtectedRoute({ children }) {

  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <div className="auth-loading">Loading CineBook...</div>;
  }

  return user
    ? children
    : <Navigate to="/login" replace />;
}


/* GUEST ROUTE */

function GuestRoute({ children }) {

  const { user, authLoading } = useAuth();

  if (authLoading) {
    return <div className="auth-loading">Loading CineBook...</div>;
  }

  return user
    ? <Navigate to="/" replace />
    : children;
}


/* ROUTES */

function AppInner() {

  const location = useLocation();

  const { user } = useAuth();

  const hideFooter =
    location.pathname.startsWith('/seats/');

  const hideNavbar =
    location.pathname === '/login' ||
    location.pathname === '/signup';

  return (

    <div className="app-shell">

      {!hideNavbar && <Navbar />}

      <main className="app-main">

        <div
          key={location.pathname}
          className="route-transition"
        >

          <Routes>

            {/* HOME */}

            <Route
              path="/"
              element={
                user
                  ? <Home />
                  : <Navigate to="/login" replace />
              }
            />


            {/* MOVIES */}

            <Route
              path="/movie/:id"
              element={
                <ProtectedRoute>
                  <MovieDetails />
                </ProtectedRoute>
              }
            />


            {/* BOOKING */}

            <Route
              path="/booking/:id"
              element={
                <ProtectedRoute>
                  <Booking />
                </ProtectedRoute>
              }
            />


            {/* SEAT SELECTION */}

            <Route
              path="/seats/:id"
              element={
                <ProtectedRoute>
                  <SeatSelection />
                </ProtectedRoute>
              }
            />


            {/* LOGIN */}

            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />


            {/* SIGNUP */}

            <Route
              path="/signup"
              element={
                <GuestRoute>
                  <Signup />
                </GuestRoute>
              }
            />


            {/* PROFILE */}

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />


            {/* BOOKINGS */}

            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <div className="page-container bookings-page">

                    <h1>My Bookings</h1>

                    <MyBookings />

                  </div>
                </ProtectedRoute>
              }
            />


            {/* FALLBACK */}

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </div>

      </main>

      {!hideFooter && !hideNavbar && <Footer />}

    </div>

  );
}


/* MAIN APP CONTENT */

function AppContent() {

  const [showIntro, setShowIntro] = useState(
    () => !sessionStorage.getItem('cinebook-intro-seen')
  );

  const finishIntro = () => {

    sessionStorage.setItem('cinebook-intro-seen', 'true');

    setShowIntro(false);

  };

  return (

    <>

      {showIntro ? (

        <SplashScreen onComplete={finishIntro} />

      ) : (

        <AppInner />

      )}

    </>

  );

}


/* MAIN APP */

export default function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <CityProvider>

          <AppContent />

        </CityProvider>

      </AuthProvider>

    </BrowserRouter>

  );

}