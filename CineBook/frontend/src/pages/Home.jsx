import React, { useState, useEffect, useCallback } from 'react';
import './Home.css';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Flame, Zap, Clock, Calendar, ChevronRight } from 'lucide-react';
import HeroBanner from '../components/HeroBanner';
import MovieCard, { MovieCardSkeleton } from '../components/MovieCard';
import { tmdb } from '../api';

const TABS = [
  { id: 'trending',    label: 'Trending',      icon: '🔥' },
  { id: 'now-playing', label: 'Now Showing',   icon: '🎬' },
  { id: 'popular',    label: 'Popular',         icon: '⭐' },
  { id: 'upcoming',   label: 'Coming Soon',     icon: '📅' },
];

function MovieGrid({ movies, loading, skeletonCount = 10 }) {
  if (loading) {
    return (
      <div className="movie-grid">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <MovieCardSkeleton key={i} />
        ))}
      </div>
    );
  }
  if (!movies.length) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🎞</div>
        <h3>No Movies Found</h3>
        <p>Try a different category or search term.</p>
      </div>
    );
  }
  return (
    <div className="movie-grid fade-in">
      {movies.map(m => <MovieCard key={m.id} movie={m} />)}
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'trending';
  const initialQ = searchParams.get('q') || '';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [movies, setMovies] = useState([]);
  const [heroMovies, setHeroMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [isSearchResult, setIsSearchResult] = useState(Boolean(initialQ));

  const fetchTabMovies = useCallback(async (tab) => {
    setLoading(true);
    setIsSearchResult(false);
    setSearchQuery('');
    try {
      const fetchers = {
        'trending':    () => tmdb.trending(),
        'now-playing': () => tmdb.nowPlaying(),
        'popular':     () => tmdb.popular(),
        'upcoming':    () => tmdb.upcoming(),
      };
      const data = await (fetchers[tab] || fetchers['trending'])();
      setMovies(data || []);
    } catch {
      setMovies([]);
    }
    setLoading(false);
  }, []);

  const fetchSearch = useCallback(async (q) => {
    if (!q.trim()) return;
    setLoading(true);
    setIsSearchResult(true);
    setSearchQuery(q);
    try {
      const data = await tmdb.search(q);
      setMovies(data || []);
    } catch {
      setMovies([]);
    }
    setLoading(false);
  }, []);

  // Hero movies (trending with backdrops)
  useEffect(() => {
    tmdb.trending().then(data => {
      setHeroMovies((data || []).filter(m => m.backdrop_path));
    }).catch(() => {});
  }, []);

  // Initial load
  useEffect(() => {
    if (initialQ) {
      fetchSearch(initialQ);
    } else {
      fetchTabMovies(initialTab);
    }
  }, []);

  // React to URL changes (search from navbar)
  useEffect(() => {
    const q = searchParams.get('q') || '';
    const tab = searchParams.get('tab') || 'trending';
    if (q && q !== searchQuery) {
      fetchSearch(q);
    } else if (!q && tab !== activeTab && !isSearchResult) {
      setActiveTab(tab);
      fetchTabMovies(tab);
    }
  }, [searchParams]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    fetchTabMovies(tab);
  };

  return (
    <div className="home-page">
      {/* Hero */}
      <HeroBanner movies={heroMovies} />

      {/* Main content */}
      <div className="home-content page-container">

        {/* Tabs */}
        <div className="tab-bar">
          {TABS.map(t => (
            <button
              key={t.id}
              className={`tab-btn ${activeTab === t.id && !isSearchResult ? 'active' : ''}`}
              onClick={() => changeTab(t.id)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Section header */}
        <div className="section-header">
          <h2 className="section-title">
            {isSearchResult
              ? `Results for "${searchQuery}"`
              : (TABS.find(t => t.id === activeTab)?.icon + ' ' + TABS.find(t => t.id === activeTab)?.label)}
          </h2>
          {isSearchResult && (
            <button
              className="btn btn-ghost"
              onClick={() => { setSearchParams({ tab: activeTab }); fetchTabMovies(activeTab); }}
            >
              Clear Search
            </button>
          )}
        </div>

        <MovieGrid movies={movies} loading={loading} skeletonCount={12} />
      </div>
    </div>
  );
}
