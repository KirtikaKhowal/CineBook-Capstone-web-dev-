import React, { useState, useEffect } from 'react';
import './MovieDetails.css';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Star, Clock, Calendar, Globe, Tag,
  Play, Ticket, Users, Video
} from 'lucide-react';
import { tmdb } from '../api';

function DetailItem({ icon, label, value }) {
  if (!value) return null;
  return (
    <div className="detail-item">
      <span className="detail-icon">{icon}</span>
      <div>
        <span className="detail-label">{label}</span>
        <span className="detail-value">{value}</span>
      </div>
    </div>
  );
}

export default function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    setLoading(true);
    setMovie(null);
    setImgLoaded(false);
    tmdb.details(id)
      .then(data => setMovie(data))
      .catch(() => setMovie(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="movie-details-page">
        <div className="details-skeleton">
          <div className="skeleton details-skeleton-backdrop" />
          <div className="page-container">
            <div className="details-skeleton-body">
              <div className="skeleton details-skeleton-poster" />
              <div className="details-skeleton-info">
                <div className="skeleton" style={{ height: 40, width: '60%', marginBottom: 16 }} />
                <div className="skeleton" style={{ height: 16, width: '40%', marginBottom: 12 }} />
                <div className="skeleton" style={{ height: 14, width: '90%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 14, width: '70%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="movie-details-page">
        <div className="page-container">
          <div className="empty-state" style={{ marginTop: 80 }}>
            <div className="empty-icon">🎬</div>
            <h3>Movie Not Found</h3>
            <p>We couldn't find this movie. It may have been removed from the database.</p>
            <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate('/')}>
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const backdrop = tmdb.backdrop(movie.backdrop_path);
  const poster = tmdb.poster(movie.poster_path, 'w500');
  const genres = movie.genres?.map(g => g.name) || [];
  const runtime = movie.runtime
    ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
    : null;
  const languages = movie.spoken_languages?.map(l => l.english_name).join(', ');
  const director = movie.credits?.crew?.find(c => c.job === 'Director')?.name;
  const cast = movie.credits?.cast?.slice(0, 8).map(a => a.name) || [];
  const trailer = movie.videos?.results?.find(v => v.type === 'Trailer' && v.site === 'YouTube');

  return (
    <div className="movie-details-page">
      {/* Backdrop */}
      {backdrop && (
        <div
          className="details-backdrop"
          style={{ backgroundImage: `url(${backdrop})` }}
        >
          <div className="details-backdrop-gradient" />
        </div>
      )}

      <div className="details-main page-container">
        {/* Back */}
        <button className="details-back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} /> Back
        </button>

        {/* Content */}
        <div className="details-content fade-in">
          {/* Poster */}
          <div className="details-poster-wrap">
            <img
              src={poster || 'https://placehold.co/400x600/16161f/333?text=No+Poster'}
              alt={movie.title}
              className={`details-poster ${imgLoaded ? 'loaded' : ''}`}
              onLoad={() => setImgLoaded(true)}
            />
            {movie.vote_average > 0 && (
              <div className="details-rating-bubble">
                <Star size={14} fill="currentColor" />
                <span>{movie.vote_average.toFixed(1)}</span>
                <span className="rating-max">/10</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="details-info">
            {genres.length > 0 && (
              <div className="details-genres">
                {genres.map(g => (
                  <span key={g} className="badge badge-red genre-chip">{g}</span>
                ))}
              </div>
            )}

            <h1 className="details-title">{movie.title}</h1>
            {movie.tagline && (
              <p className="details-tagline">"{movie.tagline}"</p>
            )}

            {/* Meta grid */}
            <div className="details-meta-grid">
              <DetailItem icon={<Clock size={15} />} label="Runtime" value={runtime} />
              <DetailItem icon={<Calendar size={15} />} label="Released" value={movie.release_date} />
              <DetailItem icon={<Globe size={15} />} label="Language" value={languages} />
              <DetailItem icon={<Tag size={15} />} label="Status" value={movie.status} />
              {director && <DetailItem icon={<Video size={15} />} label="Director" value={director} />}
            </div>

            {/* Overview */}
            {movie.overview && (
              <div className="details-overview">
                <h3>Overview</h3>
                <p>{movie.overview}</p>
              </div>
            )}

            {/* Cast */}
            {cast.length > 0 && (
              <div className="details-cast">
                <h3><Users size={16} /> Cast</h3>
                <div className="cast-tags">
                  {cast.map(name => (
                    <span key={name} className="cast-tag">{name}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="details-actions">
              <button
                className="btn btn-primary details-book-btn"
                onClick={() => navigate(`/booking/${movie.id}`, {
                  state: {
                    title: movie.title,
                    original_title: movie.original_title,
                    poster_path: movie.poster_path,
                    backdrop_path: movie.backdrop_path,
                    vote_average: movie.vote_average,
                    release_date: movie.release_date,
                    runtime: movie.runtime,
                    genres
                  }
                })}
              >
                <Ticket size={18} /> Book Tickets
              </button>

              {trailer && (
                <a
                  href={`https://www.youtube.com/watch?v=${trailer.key}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  <Play size={16} fill="currentColor" /> Watch Trailer
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
