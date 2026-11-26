'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AirQualityData,
  AirQualityInterpretation,
  CompletedActionRecord,
  Recommendation,
  UserLocation,
  UserProfile,
} from '@/types/airwise';
import {
  CommunityContribution,
  createDefaultProfile,
  loadCommunityContributions,
  loadCompletedActionsFromStorage,
  loadProfileFromStorage,
  saveCommunityContribution,
  saveCompletedActionsToStorage,
  saveProfileToStorage,
} from '@/lib/profile/defaults';
import { interpretAirQuality } from '@/lib/air-quality/interpretation';
import {
  generateDailyRecommendations,
  generateIndoorRescueRecommendations,
} from '@/lib/recommendations/engine';

interface AirwiseContextValue {
  profile: UserProfile;
  updateProfile: (next: UserProfile) => void;
  updateLocation: (loc: UserLocation) => void;
  airQuality: AirQualityData | null;
  interpretation: AirQualityInterpretation | null;
  dailyRecommendations: Recommendation[];
  indoorRecommendations: Recommendation[];
  loading: boolean;
  error: string | null;
  refreshAirQuality: () => Promise<void>;
  completedActions: CompletedActionRecord[];
  toggleActionCompleted: (rec: Recommendation) => void;
  isActionCompletedToday: (recId: string) => boolean;
  communityContributions: CommunityContribution[];
  addCommunityContribution: (actionLabel: string) => void;
  isOnboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  isLocationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
}

const AirwiseContext = createContext<AirwiseContextValue | null>(null);

export function AirwiseProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(() => createDefaultProfile());
  const [hydrated, setHydrated] = useState(false);
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completedActions, setCompletedActions] = useState<CompletedActionRecord[]>([]);
  const [communityContributions, setCommunityContributions] = useState<CommunityContribution[]>([]);
  const [isOnboardingOpen, setOnboardingOpen] = useState(false);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [todayPrefix, setTodayPrefix] = useState('');

  // Hydrate localStorage once on mount via microtask to satisfy React 19 lint rules
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setTodayPrefix(new Date().toISOString().slice(0, 10));
      const loadedProfile = loadProfileFromStorage();
      setProfile(loadedProfile);
      setCompletedActions(loadCompletedActionsFromStorage());
      setCommunityContributions(loadCommunityContributions());
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const fetchAirQualityForLocation = useCallback(async (loc: UserLocation) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        lat: String(loc.latitude),
        lon: String(loc.longitude),
        name: loc.name,
        country: loc.country,
        source: loc.source,
      });
      const res = await fetch(`/api/air-quality?${params.toString()}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Failed to load air quality data (HTTP ${res.status}).`);
      }
      const data = (await res.json()) as AirQualityData;
      setAirQuality(data);
    } catch (err) {
      // Preserve previously fetched airQuality data if available
      setError(
        err instanceof Error
          ? err.message
          : 'Air quality data is temporarily unavailable. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let active = true;
    const loc = profile.location;
    Promise.resolve().then(() => {
      if (active) {
        void fetchAirQualityForLocation(loc);
      }
    });
    return () => {
      active = false;
    };
  }, [hydrated, profile.location, fetchAirQualityForLocation]);

  const updateProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    saveProfileToStorage(next);
  }, []);

  const updateLocation = useCallback(
    (loc: UserLocation) => {
      const next = { ...profile, location: loc };
      setProfile(next);
      saveProfileToStorage(next);
    },
    [profile]
  );

  const refreshAirQuality = useCallback(async () => {
    await fetchAirQualityForLocation(profile.location);
  }, [fetchAirQualityForLocation, profile.location]);

  const interpretation = useMemo(() => {
    if (!airQuality) return null;
    return interpretAirQuality(airQuality, profile);
  }, [airQuality, profile]);

  const dailyRecommendations = useMemo(() => {
    if (!airQuality || !interpretation) return [];
    return generateDailyRecommendations(airQuality, interpretation, profile);
  }, [airQuality, interpretation, profile]);

  const indoorRecommendations = useMemo(() => {
    if (!airQuality || !interpretation) return [];
    return generateIndoorRescueRecommendations(airQuality, interpretation, profile);
  }, [airQuality, interpretation, profile]);

  const isActionCompletedToday = useCallback(
    (recId: string) =>
      Boolean(todayPrefix) &&
      completedActions.some(
        (item) => item.recommendationId === recId && item.completedAt.startsWith(todayPrefix)
      ),
    [completedActions, todayPrefix]
  );

  const toggleActionCompleted = useCallback(
    (rec: Recommendation) => {
      const currentDay = todayPrefix || new Date().toISOString().slice(0, 10);
      setCompletedActions((prev) => {
        const existsToday = prev.some(
          (item) => item.recommendationId === rec.id && item.completedAt.startsWith(currentDay)
        );
        let next: CompletedActionRecord[];
        if (existsToday) {
          next = prev.filter(
            (item) => !(item.recommendationId === rec.id && item.completedAt.startsWith(currentDay))
          );
        } else {
          const newRecord: CompletedActionRecord = {
            id: `${rec.id}-${Date.now()}`,
            recommendationId: rec.id,
            title: rec.title,
            category: rec.category,
            completedAt: new Date().toISOString(),
            outdoorMinutesShifted: rec.outdoorMinutesShifted ?? 0,
            indoorSourceReduced: Boolean(rec.indoorSourceReduced),
            estimatedProxySaved: rec.estimatedProxySaved ?? 0,
          };
          next = [newRecord, ...prev].slice(0, 200);
        }
        saveCompletedActionsToStorage(next);
        return next;
      });
    },
    [todayPrefix]
  );

  const addCommunityContribution = useCallback(
    (actionLabel: string) => {
      const updated = saveCommunityContribution({
        id: `comm-${Date.now()}`,
        actionLabel,
        city: profile.location.name,
        date: new Date().toISOString(),
      });
      setCommunityContributions(updated);
    },
    [profile.location.name]
  );

  const value: AirwiseContextValue = {
    profile,
    updateProfile,
    updateLocation,
    airQuality,
    interpretation,
    dailyRecommendations,
    indoorRecommendations,
    loading,
    error,
    refreshAirQuality,
    completedActions,
    toggleActionCompleted,
    isActionCompletedToday,
    communityContributions,
    addCommunityContribution,
    isOnboardingOpen,
    setOnboardingOpen,
    isLocationModalOpen,
    setLocationModalOpen,
  };

  return <AirwiseContext.Provider value={value}>{children}</AirwiseContext.Provider>;
}

export function useAirwise() {
  const ctx = useContext(AirwiseContext);
  if (!ctx) {
    throw new Error('useAirwise must be used inside AirwiseProvider');
  }
  return ctx;
}
