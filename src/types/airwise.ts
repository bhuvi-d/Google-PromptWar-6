import { z } from 'zod';

export const LocationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  country: z.string().min(1),
  admin1: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezone: z.string().optional(),
  source: z.enum(['search', 'geolocation', 'default']).default('default'),
});

export type UserLocation = z.infer<typeof LocationSchema>;

export const LifestyleSchema = z.enum([
  'student',
  'working_professional',
  'work_from_home',
  'homemaker',
  'other',
]);
export type Lifestyle = z.infer<typeof LifestyleSchema>;

export const CommuteTypeSchema = z.enum([
  'walk',
  'public_transit',
  'car_cab',
  'bicycle_two_wheeler',
  'none',
]);
export type CommuteType = z.infer<typeof CommuteTypeSchema>;

export const BudgetLevelSchema = z.enum(['zero_cost', 'low_cost', 'moderate']);
export type BudgetLevel = z.infer<typeof BudgetLevelSchema>;

export const HomeTypeSchema = z.enum(['apartment', 'house']);
export type HomeType = z.infer<typeof HomeTypeSchema>;

export const UserProfileSchema = z.object({
  id: z.string().default('default-household'),
  onboardingCompleted: z.boolean().default(false),
  location: LocationSchema,
  lifestyle: LifestyleSchema.default('working_professional'),
  routine: z.object({
    wakeUpTime: z.string().default('07:00'),
    workStartTime: z.string().default('09:00'),
    workEndTime: z.string().default('18:00'),
    commuteDurationMinutes: z.number().min(0).max(240).default(35),
    commuteType: CommuteTypeSchema.default('public_transit'),
    outdoorExerciseTime: z.string().default('07:30'),
    outdoorExerciseDurationMinutes: z.number().min(0).max(180).default(30),
    regularOutdoorErrands: z.boolean().default(true),
    errandsTime: z.string().default('18:30'),
  }),
  household: z.object({
    membersCount: z.number().min(1).max(20).default(2),
    hasChildren: z.boolean().default(false),
    hasElderly: z.boolean().default(false),
    hasRespiratorySensitive: z.boolean().default(false),
    hasPets: z.boolean().default(false),
  }),
  home: z.object({
    homeType: HomeTypeSchema.default('apartment'),
    windowsFaceBusyRoad: z.boolean().default(false),
    hasExhaustVentilation: z.boolean().default(true),
    hasAirPurifier: z.boolean().default(false),
    cookingFuelOrHabit: z.enum(['gas_standard', 'electric_induction', 'high_smoke_frying', 'solid_fuel']).default('gas_standard'),
    indoorSmokeSources: z.array(z.enum(['incense', 'candles', 'tobacco', 'mosquito_coils', 'none'])).default(['none']),
  }),
  preferences: z.object({
    budgetLevel: BudgetLevelSchema.default('low_cost'),
    preferredActivities: z.array(z.string()).default(['walking', 'errands']),
    indoorAlternatives: z.array(z.string()).default(['yoga_stretching', 'home_bodyweight']),
  }),
  updatedAt: z.string().optional(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

export interface HourlyAirQualityPoint {
  time: string; // ISO string in location timezone
  hourLabel: string; // e.g. "07:00"
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  carbon_monoxide: number | null;
  us_aqi: number | null;
  european_aqi: number | null;
}

export interface CurrentAirQuality {
  time: string;
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  carbon_monoxide: number | null;
  us_aqi: number | null;
  european_aqi: number | null;
}

export interface AirQualityData {
  location: UserLocation;
  timezone: string;
  timezoneAbbreviation: string;
  elevation: number | null;
  current: CurrentAirQuality;
  hourly: HourlyAirQualityPoint[];
  metadata: {
    provider: string;
    modelNote: string;
    isForecastBased: boolean;
    fetchedAt: string;
  };
}

export type AirQualityLevel =
  | 'low'
  | 'moderate'
  | 'elevated'
  | 'high'
  | 'very_high'
  | 'unavailable';

export type ForecastTrend = 'improving' | 'worsening' | 'steady' | 'insufficient_data';

export interface AirQualityInterpretation {
  level: AirQualityLevel;
  label: string;
  summary: string;
  dominantPollutant: string | null;
  aqiStandardLabel: string | null;
  aqiValue: number | null;
  trend: ForecastTrend;
  trendExplanation: string;
  vulnerabilityAdjusted: boolean;
  vulnerabilityNote: string | null;
}

export type RecommendationCategory =
  | 'schedule'
  | 'commute'
  | 'exercise'
  | 'ventilation'
  | 'indoor_particle'
  | 'cooking'
  | 'smoke_fragrance'
  | 'budget_upgrade';

export interface Recommendation {
  id: string;
  category: RecommendationCategory;
  title: string;
  what: string;
  when: string;
  why: string;
  expectedBenefit: string;
  difficultyOrCost: 'Free' | 'Low cost' | 'Optional upgrade';
  alternative: string;
  priority: 'high' | 'medium' | 'low';
  outdoorMinutesShifted?: number;
  indoorSourceReduced?: boolean;
  estimatedProxySaved?: number;
}

export interface RoutineSegment {
  label: string;
  hourIndex: number; // index in hourly array or -1 for indoor
  durationHours: number;
  isIndoor: boolean;
}

export interface RoutineComparisonResult {
  valid: boolean;
  errorMessage?: string;
  originalLabel: string;
  alternativeLabel: string;
  originalProxy: number | null; // µg/m³·hr
  alternativeProxy: number | null; // µg/m³·hr
  absoluteDifference: number | null;
  relativePercentDifference: number | null;
  explanation: string;
  limitations: string[];
}

export type BestTimeActivity =
  | 'walk'
  | 'outdoor_exercise'
  | 'ventilate_home'
  | 'errands'
  | 'children_outside'
  | 'cycling_commute';

export interface BestTimeWindow {
  hourLabel: string;
  time: string;
  pm2_5: number | null;
  pm10: number | null;
  us_aqi: number | null;
  rank: number;
  reason: string;
}

export interface BestTimeResult {
  activity: BestTimeActivity;
  activityLabel: string;
  hasFavorableWindow: boolean;
  headline: string;
  explanation: string;
  indoorAlternative: string;
  topWindows: BestTimeWindow[];
}

export interface CompletedActionRecord {
  id: string;
  recommendationId: string;
  title: string;
  category: RecommendationCategory;
  completedAt: string; // ISO date
  outdoorMinutesShifted: number;
  indoorSourceReduced: boolean;
  estimatedProxySaved: number;
}

export interface AskAirwiseMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'ai' | 'deterministic_fallback';
  provider?: string;
}
