import React, { createContext, useContext, useState, useEffect } from 'react';

const CityContext = createContext(null);

const DEFAULT_CITY = {
  name: 'Delhi-NCR',
  code: 'NCR',
  slug: 'national-capital-region-ncr',
  lat: '28.6139',
  lng: '77.209'
};

export function CityProvider({ children }) {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [cities, setCities] = useState({ top: [DEFAULT_CITY], other: [] });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cinebook_city');
      if (saved) setCity(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);

  const changeCity = (newCity) => {
    setCity(newCity);
    localStorage.setItem('cinebook_city', JSON.stringify(newCity));
  };

  return (
    <CityContext.Provider value={{ city, cities, setCities, changeCity, DEFAULT_CITY }}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const ctx = useContext(CityContext);
  if (!ctx) throw new Error('useCity must be used within CityProvider');
  return ctx;
}
