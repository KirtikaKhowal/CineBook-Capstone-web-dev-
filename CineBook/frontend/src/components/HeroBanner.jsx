import React, { useState, useEffect } from 'react';
import './HeroBanner.css';

import {
  Play,
  Info,
  ChevronLeft,
  ChevronRight,
  Star,
  Sparkles
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import { tmdb } from '../api';

export default function HeroBanner({ movies = [] }) {

  const navigate = useNavigate();

  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const featured = movies
    .filter(m => m.backdrop_path)
    .slice(0, 5);

  const movie = featured[current];

  // Automatic slider
  useEffect(() => {

    if (featured.length <= 1 || paused) return;

    const timer = setInterval(() => {

      setCurrent(prev => (prev + 1) % featured.length);

    }, 7000);

    return () => clearInterval(timer);

  }, [current, featured.length, paused]);

  const prev = () => {
    setCurrent(prev =>
      (prev - 1 + featured.length) % featured.length
    );
  };

  const next = () => {
    setCurrent(prev =>
      (prev + 1) % featured.length
    );
  };

  if (!movie) {

    return (

      <section className="hero-placeholder">

        <div className="hero-placeholder-content">

          <Sparkles size={30} />

          <h1>
            Discover Your Next
            <span> Movie Experience</span>
          </h1>

          <p>
            Discover movies. Explore cinema. Book your moments.
          </p>

        </div>

      </section>

    );

  }

  const backdrop = tmdb.backdrop(movie.backdrop_path);
  const poster = tmdb.poster(movie.poster_path, 'w500');

  return (

    <section
      className="hero-banner"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >

      {/* BACKGROUND */}

      <div
        key={`bg-${movie.id}`}
        className="hero-bg"
        style={{
          backgroundImage: `url(${backdrop})`
        }}
      />

      <div className="hero-vignette" />

      <div className="hero-gradient-left" />

      <div className="hero-gradient-bottom" />


      {/* TOP LABEL */}

      <div className="hero-top-label">

        <span className="hero-live-dot" />

        <span>NOW SHOWING</span>

        <span className="hero-label-divider">/</span>

        <span>CINEBOOK SPOTLIGHT</span>

      </div>


      {/* MAIN CONTENT */}

      <div className="hero-content page-container">

        <div
          key={`info-${movie.id}`}
          className="hero-info"
        >

          {/* TAGS */}

          <div className="hero-tags">

            {movie.vote_average > 0 && (

              <span className="hero-rating">

                <Star size={14} fill="currentColor" />

                {movie.vote_average.toFixed(1)}

                <span>/10</span>

              </span>

            )}

            {movie.release_date && (

              <span className="hero-year">

                {movie.release_date.slice(0, 4)}

              </span>

            )}

            <span className="hero-quality">
              FEATURED
            </span>

          </div>


          {/* TITLE */}

          <h1 className="hero-title">

            {movie.title}

          </h1>


          {/* DESCRIPTION */}

          <p className="hero-overview">

            {movie.overview
              ? movie.overview.length > 210
                ? movie.overview.slice(0, 210) + '...'
                : movie.overview
              : 'Experience the magic of cinema with CineBook.'}

          </p>


          {/* BUTTONS */}

          <div className="hero-actions">

            <button
              className="hero-book-btn"
              onClick={() => navigate(`/movie/${movie.id}`)}
            >

              <Play size={18} fill="currentColor" />

              Book Tickets

            </button>


            <button
              className="hero-info-btn"
              onClick={() => navigate(`/movie/${movie.id}`)}
            >

              <Info size={18} />

              Explore Movie

            </button>

          </div>


          {/* FOOTER LABEL */}

          <div className="hero-bottom-info">

            <Sparkles size={14} />

            <span>
              YOUR NEXT CINEMA EXPERIENCE STARTS HERE
            </span>

          </div>

        </div>


        {/* FLOATING POSTER */}

        {poster && (

          <div
            key={`poster-${movie.id}`}
            className="hero-poster-container"
          >

            <div className="hero-poster-glow" />

            <div className="hero-poster-frame">

              <img
                src={poster}
                alt={movie.title}
                className="hero-poster"
              />

              <div className="hero-poster-overlay">

                <span>NOW FEATURED</span>

                <strong>{movie.title}</strong>

              </div>

            </div>

          </div>

        )}

      </div>


      {/* NAVIGATION */}

      {featured.length > 1 && (

        <div className="hero-navigation">

          <button
            className="hero-arrow"
            onClick={prev}
            aria-label="Previous movie"
          >

            <ChevronLeft size={22} />

          </button>

          <div className="hero-counter">

            <span>
              {String(current + 1).padStart(2, '0')}
            </span>

            <div className="hero-progress">

              <div
                key={current}
                className={`hero-progress-fill ${paused ? 'paused' : ''}`}
              />

            </div>

            <span>
              {String(featured.length).padStart(2, '0')}
            </span>

          </div>

          <button
            className="hero-arrow"
            onClick={next}
            aria-label="Next movie"
          >

            <ChevronRight size={22} />

          </button>

        </div>

      )}

    </section>

  );

}