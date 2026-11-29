import React, { useState, useEffect } from 'react';
import './CityModal.css';
import { X, Search, MapPin } from 'lucide-react';
import { useCity } from '../context/CityContext';
import { bms } from '../api';

export default function CityModal({ onClose }) {
  const { city, changeCity } = useCity();
  const [search, setSearch] = useState('');
  const [topCities, setTopCities] = useState([]);
  const [otherCities, setOtherCities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bms.regions()
      .then(data => {
        setTopCities(data.top_cities || []);
        setOtherCities(data.other_cities || []);
      })
      .catch(() => {/* keep defaults */})
      .finally(() => setLoading(false));
  }, []);

  const normalize = (city) => ({
    name: city.name,
    code: city.code,
    slug: city.slug,
    lat: city.lat,
    lng: city.lng || city.lon,
  });

  const selectCity = (c) => {
    changeCity(normalize(c));
    onClose();
  };

  const filter = (arr) =>
    arr.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.code && c.code.toLowerCase().includes(search.toLowerCase()))
    );

  return (
    <div className="city-modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="city-modal">
        <div className="city-modal-header">
          <h2>Select City</h2>
          <button className="city-modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="city-search-wrapper">
          <Search size={15} className="city-search-icon" />
          <input
            autoFocus
            type="text"
            placeholder="Search cities..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="city-search-input"
          />
        </div>

        {loading ? (
          <div className="city-loading"><div className="spinner" /></div>
        ) : (
          <div className="city-scroll">
            {!search && topCities.length > 0 && (
              <div className="city-section">
                <div className="city-section-title">Popular Cities</div>
                <div className="city-grid popular">
                  {topCities.map(c => (
                    <button
                      key={c.code}
                      className={`city-chip popular ${city.code === c.code ? 'active' : ''}`}
                      onClick={() => selectCity(c)}
                    >
                      <MapPin size={12} />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(search ? filter([...topCities, ...otherCities]) : otherCities).length > 0 && (
              <div className="city-section">
                {!search && <div className="city-section-title">All Cities</div>}
                <div className="city-grid">
                  {(search ? filter([...topCities, ...otherCities]) : otherCities).map(c => (
                    <button
                      key={c.code}
                      className={`city-chip ${city.code === c.code ? 'active' : ''}`}
                      onClick={() => selectCity(c)}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {search && filter([...topCities, ...otherCities]).length === 0 && (
              <div className="city-no-results">No cities found for "{search}"</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
