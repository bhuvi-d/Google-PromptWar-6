import {
  CompletedActionRecord,
  UserProfile,
  UserProfileSchema,
} from '../../types/airwise';
import { DEFAULT_LOCATION } from '../air-quality/open-meteo';

export const PROFILE_STORAGE_KEY = 'airwise_user_profile_v1';
export const ACTIONS_STORAGE_KEY = 'airwise_completed_actions_v1';
export const COMMUNITY_STORAGE_KEY = 'airwise_community_commute_v1';

export function createDefaultProfile(): UserProfile {
  return UserProfileSchema.parse({
    id: 'default-household',
    onboardingCompleted: false,
    location: DEFAULT_LOCATION,
    lifestyle: 'working_professional',
    routine: {
      wakeUpTime: '07:00',
      workStartTime: '09:00',
      workEndTime: '18:00',
      commuteDurationMinutes: 35,
      commuteType: 'public_transit',
      outdoorExerciseTime: '07:30',
      outdoorExerciseDurationMinutes: 30,
      regularOutdoorErrands: true,
      errandsTime: '18:30',
    },
    household: {
      membersCount: 3,
      hasChildren: false,
      hasElderly: false,
      hasRespiratorySensitive: false,
      hasPets: false,
    },
    home: {
      homeType: 'apartment',
      windowsFaceBusyRoad: true,
      hasExhaustVentilation: true,
      hasAirPurifier: false,
      cookingFuelOrHabit: 'gas_standard',
      indoorSmokeSources: ['none'],
    },
    preferences: {
      budgetLevel: 'low_cost',
      preferredActivities: ['walking', 'errands'],
      indoorAlternatives: ['yoga_stretching', 'home_bodyweight'],
    },
  });
}

export function loadProfileFromStorage(): UserProfile {
  if (typeof window === 'undefined') {
    return createDefaultProfile();
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw);
    const result = UserProfileSchema.safeParse(parsed);
    if (result.success) {
      return result.data;
    }
    return createDefaultProfile();
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfileToStorage(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    const withTimestamp = { ...profile, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(withTimestamp));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCompletedActionsFromStorage(): CompletedActionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ACTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletedActionsToStorage(records: CompletedActionRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export interface CommunityContribution {
  id: string;
  actionLabel: string;
  city: string;
  date: string;
}

export function loadCommunityContributions(): CommunityContribution[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCommunityContribution(entry: CommunityContribution): CommunityContribution[] {
  const existing = loadCommunityContributions();
  const updated = [entry, ...existing].slice(0, 50);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  }
  return updated;
}
