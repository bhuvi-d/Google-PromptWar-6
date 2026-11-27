import {
  BestTimeActivity,
  BestTimeResult,
  BestTimeWindow,
  HourlyAirQualityPoint,
  UserProfile,
} from '../../types/airwise';
import { findCurrentHourIndex, hasVulnerableMember } from '../air-quality/interpretation';

const ACTIVITY_CONFIG: Record<
  BestTimeActivity,
  {
    label: string;
    minHour: number;
    maxHour: number;
    maxRecommendedPm25: number;
    indoorAlternative: string;
  }
> = {
  walk: {
    label: 'Go for a walk',
    minHour: 6,
    maxHour: 21,
    maxRecommendedPm25: 55,
    indoorAlternative: 'Do a 15-minute indoor mobility walk or gentle stretching at home.',
  },
  outdoor_exercise: {
    label: 'Outdoor exercise',
    minHour: 6,
    maxHour: 20,
    maxRecommendedPm25: 40,
    indoorAlternative: 'Switch to an indoor bodyweight, yoga, or stationary workout today.',
  },
  ventilate_home: {
    label: 'Ventilate my home',
    minHour: 7,
    maxHour: 21,
    maxRecommendedPm25: 45,
    indoorAlternative:
      'Keep exterior windows closed and use kitchen/bath exhaust fans briefly only while cooking.',
  },
  errands: {
    label: 'Run errands',
    minHour: 8,
    maxHour: 21,
    maxRecommendedPm25: 75,
    indoorAlternative: 'Batch essential errands into one brief trip or use delivery where available.',
  },
  children_outside: {
    label: 'Take children outside',
    minHour: 8,
    maxHour: 19,
    maxRecommendedPm25: 35,
    indoorAlternative: 'Plan indoor creative play, reading, or active indoor games today.',
  },
  cycling_commute: {
    label: 'Cycling or active commute',
    minHour: 6,
    maxHour: 21,
    maxRecommendedPm25: 45,
    indoorAlternative: 'Use enclosed public transit or carpool on high-pollution hours.',
  },
};

function parseHour(hourLabel: string): number {
  const [h] = hourLabel.split(':').map(Number);
  return Number.isFinite(h) ? h : 12;
}

/**
 * Plans the best time to perform an outdoor or home activity based on the hourly PM2.5 forecast.
 * Returns the top-3 cleanest upcoming windows and whether a favorable window exists.
 * When a vulnerable household member is present, thresholds are tightened by 20%.
 *
 * @param activity  - Activity type (walk, outdoor_exercise, ventilate_home, errands, etc.)
 * @param hourly    - Hourly air quality forecast array from Open-Meteo
 * @param currentTimeIso - ISO-8601 current time string used to slice the upcoming 24-hour window
 * @param profile   - Optional user profile; if present, vulnerability adjustments are applied
 * @returns BestTimeResult with ranked windows, headline, indoor alternative, and explanation
 */
export function planBestTimeTo(
  activity: BestTimeActivity,
  hourly: HourlyAirQualityPoint[],
  currentTimeIso: string,
  profile?: UserProfile | null
): BestTimeResult {
  const cfg = ACTIVITY_CONFIG[activity];
  const vulnerable = hasVulnerableMember(profile);
  const threshold = vulnerable ? Math.round(cfg.maxRecommendedPm25 * 0.8) : cfg.maxRecommendedPm25;

  const startIdx = Math.max(0, findCurrentHourIndex(hourly, currentTimeIso));
  const upcoming = hourly.slice(startIdx, startIdx + 24);

  const candidates = upcoming.filter((pt) => {
    if (pt.pm2_5 === null) return false;
    const hr = parseHour(pt.hourLabel);
    return hr >= cfg.minHour && hr <= cfg.maxHour;
  });

  if (candidates.length === 0) {
    return {
      activity,
      activityLabel: cfg.label,
      hasFavorableWindow: false,
      headline: 'Forecast data unavailable for upcoming hours',
      explanation:
        'Hourly PM2.5 predictions are missing for the relevant daytime hours, so a cleaner window cannot be ranked.',
      indoorAlternative: cfg.indoorAlternative,
      topWindows: [],
    };
  }

  const sorted = [...candidates].sort((a, b) => (a.pm2_5 ?? 9999) - (b.pm2_5 ?? 9999));
  const top3 = sorted.slice(0, 3);
  const bestPm25 = top3[0].pm2_5 ?? 9999;
  const hasFavorableWindow = bestPm25 <= threshold;

  const topWindows: BestTimeWindow[] = top3.map((pt, idx) => ({
    hourLabel: pt.hourLabel,
    time: pt.time,
    pm2_5: pt.pm2_5,
    pm10: pt.pm10,
    us_aqi: pt.us_aqi,
    rank: idx + 1,
    reason:
      pt.pm2_5 !== null && pt.pm2_5 <= threshold
        ? `Comparatively lower predicted pollution period (~${Math.round(pt.pm2_5)} µg/m³ PM2.5).`
        : `Lowest among upcoming hours (~${Math.round(pt.pm2_5 ?? 0)} µg/m³ PM2.5), though still above ${threshold} µg/m³.`,
  }));

  if (!hasFavorableWindow) {
    return {
      activity,
      activityLabel: cfg.label,
      hasFavorableWindow: false,
      headline: 'No favorable outdoor window found in the next 24 hours',
      explanation: `Even the lowest predicted daytime hour (${top3[0].hourLabel}) is modeled at ~${Math.round(bestPm25)} µg/m³ PM2.5, which exceeds the ${threshold} µg/m³ threshold for "${cfg.label.toLowerCase()}".`,
      indoorAlternative: cfg.indoorAlternative,
      topWindows,
    };
  }

  return {
    activity,
    activityLabel: cfg.label,
    hasFavorableWindow: true,
    headline: `Comparatively lower predicted pollution period: ${top3[0].hourLabel}`,
    explanation: `Ranked by lowest modeled PM2.5 among daytime hours (${cfg.minHour}:00–${cfg.maxHour}:00). Note: "comparatively lower" does not mean zero risk—monitor local visibility and comfort.`,
    indoorAlternative: cfg.indoorAlternative,
    topWindows,
  };
}
