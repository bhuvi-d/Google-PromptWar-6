'use client';

import React, { useEffect, useState } from 'react';
import { LocateFixed, MapPin, Search, X, Loader2, AlertCircle } from 'lucide-react';
import { UserLocation } from '@/types/airwise';
import { useAirwise } from '@/context/AirwiseContext';

const QUICK_CITIES: UserLocation[] = [
  {
    id: 'default-delhi',
    name: 'Delhi',
    country: 'India',
    admin1: 'Delhi',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    source: 'default',
  },
  {
    id: 'quick-lahore',
    name: 'Lahore',
    country: 'Pakistan',
    admin1: 'Punjab',
    latitude: 31.5497,
    longitude: 74.3436,
    timezone: 'Asia/Karachi',
    source: 'search',
  },
  {
    id: 'quick-london',
    name: 'London',
    country: 'United Kingdom',
    admin1: 'England',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    source: 'search',
  },
  {
    id: 'quick-beijing',
    name: 'Beijing',
    country: 'China',
    admin1: 'Beijing',
    latitude: 39.9042,
    longitude: 116.4074,
    timezone: 'Asia/Shanghai',
    source: 'search',
  },
];

export function LocationPickerModal() {
  const { isLocationModalOpen, setLocationModalOpen, updateLocation, profile } = useAirwise();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) {
          throw new Error('Could not search cities right now.');
        }
        const data = (await res.json()) as { results: UserLocation[] };
        setResults(data.results ?? []);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Search failed.');
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, isLocationModalOpen]);

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLocationModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocationModalOpen, setLocationModalOpen]);

  if (!isLocationModalOpen) return null;

  const handleSelect = (loc: UserLocation) => {
    updateLocation(loc);
    setLocationModalOpen(false);
    setQuery('');
  };

  const handleGeolocate = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setSearchError('Browser geolocation is not available. Please search for your city below.');
      return;
    }
    setGeoLoading(true);
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        handleSelect({
          name: 'Current Location',
          country: 'Browser GPS',
          latitude: Math.round(pos.coords.latitude * 10000) / 10000,
          longitude: Math.round(pos.coords.longitude * 10000) / 10000,
          source: 'geolocation',
        });
      },
      () => {
        setGeoLoading(false);
        setSearchError(
          'Location permission was denied or unavailable. You can search and select any city manually.'
        );
      },
      { timeout: 8000 }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-[#D4E0D7] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D4E0D7]">
          <div>
            <h2 id="location-modal-title" className="text-base font-semibold text-[#1A2320]">
              Select your location
            </h2>
            <p className="text-xs text-[#535E57]">
              Currently viewing: {profile.location.name}, {profile.location.country}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(false)}
            className="p-1.5 rounded-lg text-[#535E57] hover:bg-[#EEF4EF] transition-colors"
            aria-label="Close location modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#717D75] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                aria-label="Search city name"
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (next.trim().length < 2) {
                    setResults([]);
                    setSearchError(null);
                  }
                }}
                placeholder="Search city (e.g., Delhi, Lahore, London, Tokyo)..."
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E3E8E3] bg-[#F7F8F5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#245C48]/30 focus:border-[#245C48]"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={handleGeolocate}
              disabled={geoLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#DDE9DF] bg-[#EEF4EF] text-[#245C48] text-sm font-medium hover:bg-[#DDE9DF] transition-colors disabled:opacity-60"
            >
              {geoLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Use GPS</span>
            </button>
          </div>

          {searchError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#FDF7EA] border border-[#E8B75A]/40 text-xs text-[#252B27]">
              <AlertCircle className="w-4 h-4 text-[#B84A39] shrink-0 mt-0.5" />
              <span>{searchError}</span>
            </div>
          )}

          {searching && (
            <div className="flex items-center gap-2 text-sm text-[#535E57] py-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#245C48]" />
              <span>Searching cities...</span>
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-1 max-h-56 overflow-y-auto">
              <p className="text-xs font-medium text-[#717D75] uppercase tracking-wide px-1">
                Matching cities
              </p>
              {results.map((loc) => (
                <button
                  key={`${loc.id}-${loc.latitude}-${loc.longitude}`}
                  type="button"
                  onClick={() => handleSelect(loc)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#EEF4EF] text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#245C48] shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-[#252B27]">
                        {loc.name}
                        {loc.admin1 ? `, ${loc.admin1}` : ''}
                      </div>
                      <div className="text-xs text-[#535E57]">{loc.country}</div>
                    </div>
                  </div>
                  <span className="text-xs text-[#717D75] font-mono">
                    {loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {query.trim().length >= 2 && !searching && results.length === 0 && !searchError && (
            <p className="text-sm text-[#535E57] py-2">
              No matching cities found for &ldquo;{query}&rdquo;. Try another spelling.
            </p>
          )}

          <div>
            <p className="text-xs font-medium text-[#717D75] uppercase tracking-wide mb-2">
              Quick presets
            </p>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_CITIES.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => handleSelect(city)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E3E8E3] hover:border-[#245C48] hover:bg-[#EEF4EF]/60 text-left transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#245C48] shrink-0" />
                  <div className="truncate">
                    <span className="text-sm font-medium text-[#252B27]">{city.name}</span>
                    <span className="text-xs text-[#717D75] ml-1">{city.country}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
