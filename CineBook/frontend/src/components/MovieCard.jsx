import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Play, Ticket, Clock } from 'lucide-react';
import { tmdb } from '../api';
import './MovieCard.css';

const genreMap = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  18: 'Drama',
  14: 'Fantasy',
  27: 'Horror',
  10749: 'Romance',
  878: 'Sci-Fi',
  53: 'Thriller'
};

export default function MovieCard({ movie }) {
  const navigate = useNavigate();

  if (!movie) return null;

  const poster = movie.poster_path
    ? tmdb.poster(movie.poster_path)
    : '';

  const rating = movie.vote_average
    ? movie.vote_average.toFixed(1)
    : 'N/A';

  const genres = movie.genre_ids
    ? movie.genre_ids.slice(0, 2).map(id => genreMap[id]).filter(Boolean)
    : movie.genres?.slice(0, 2).map(g => g.name) || [];

  const releaseYear = movie.release_date
    ? movie.release_date.slice(0, 4)
    : 'Coming Soon';

  return (
    <article
      className="premium-movie-card"
      onClick={() => navigate(`/movie/${movie.id}`)}
    >
      <div className="movie-poster-container">

        {poster ? (
          <img
            src={poster}
            alt={movie.title}
            className="premium-movie-poster"
            loading="lazy"
          />
        ) : (
          <div className="movie-no-poster">CINEBOOK</div>
        )}

        <div className="poster-shine"></div>
        <div className="poster-vignette"></div>

        <div className="movie-rating">
          <Star size={13} fill="currentColor" />
          <span>{rating}</span>
        </div>

        <div className="movie-card-overlay">
          <div className="overlay-content">
            <span className="overlay-label">CINEBOOK EXCLUSIVE</span>

            <h3>{movie.title || movie.name}</h3>

            <div className="overlay-meta">
              <span>{releaseYear}</span>
              <span className="meta-dot">•</span>
              <span>{genres[0] || 'Movie'}</span>
            </div>

            <button
              className="card-book-btn"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/movie/${movie.id}`);
              }}
            >
              <Ticket size={15} />
              Book Tickets
            </button>
          </div>
        </div>

        <div className="movie-card-play">
          <Play size={20} fill="currentColor" />
        </div>
      </div>

      <div className="premium-movie-info">
        <div className="movie-title-row">
          <h3>{movie.title || movie.name}</h3>
          <span className="movie-year">{releaseYear}</span>
        </div>

        <div className="movie-genres">
          {genres.length > 0
            ? genres.map((genre, index) => (
                <span key={index}>{genre}</span>
              ))
            : <span>Now Showing</span>
          }
        </div>
      </div>
    </article>
  );
}
export function MovieCardSkeleton() {
  return (
    <div className="premium-movie-card skeleton-card">
      <div className="movie-poster-container skeleton-poster"></div>

      <div className="premium-movie-info">
        <div className="skeleton-line"></div>
        <div className="skeleton-line short"></div>
      </div>
    </div>
  );
}