import {
  AirQualityData,
  AirQualityInterpretation,
  AirQualityLevel,
  CurrentAirQuality,
  ForecastTrend,
  HourlyAirQualityPoint,
  UserProfile,
} from '../../types/airwise';

export function hasVulnerableMember(profile?: UserProfile | null): boolean {
  if (!profile) return false;
  return (
    profile.household.hasChildren ||
    profile.household.hasElderly ||
    profile.household.hasRespiratorySensitive
  );
}

/**
 * Categorizes air quality transparently using PM2.5 (µg/m³) primarily,
 * falling back to PM10 (µg/m³) if PM2.5 is missing.
 * Applies a more conservative threshold when vulnerable household members are present.
 */
export function categorizeAirQuality(
  pm2_5: number | null,
  pm10: number | null,
  profile?: UserProfile | null
): { level: AirQualityLevel; label: string; summary: string; vulnerabilityAdjusted: boolean } {
  const vulnerable = hasVulnerableMember(profile);

  if (pm2_5 === null && pm10 === null) {
    return {
      level: 'unavailable',
      label: 'Data unavailable',
      summary:
        'Particulate matter concentrations are currently missing from the forecast response. Avoid guessing air quality conditions.',
      vulnerabilityAdjusted: false,
    };
  }

  // Use PM2.5 as primary indicator; if missing, derive conservative tier from PM10
  const metric = pm2_5 !== null ? pm2_5 : (pm10 as number) * 0.5;
  // Vulnerable households shift thresholds slightly more conservatively
  const factor = vulnerable ? 0.8 : 1.0;

  if (metric <= 15 * factor) {
    return {
      level: 'low',
      label: 'Relatively Low',
      summary: vulnerable
        ? 'Modeled particulate levels are relatively low, though sensitive household members should still monitor comfort outdoors.'
        : 'Modeled particulate levels are relatively low for most routine outdoor activities.',
      vulnerabilityAdjusted: vulnerable,
    };
  }

  if (metric <= 35 * factor) {
    return {
      level: 'moderate',
      label: 'Moderate',
      summary: vulnerable
        ? 'Moderate particulate levels. Consider shorter or lower-intensity outdoor time for children, older adults, or respiratory-sensitive members.'
        : 'Moderate particulate levels. Routine errands are generally manageable, while prolonged intense outdoor exertion is best timed for cleaner hours.',
      vulnerabilityAdjusted: vulnerable,
    };
  }

  if (metric <= 65 * factor) {
    return {
      level: 'elevated',
      label: 'Elevated',
      summary: vulnerable
        ? 'Elevated pollution. Shift outdoor exercise indoors and limit unnecessary outdoor exposure for vulnerable household members.'
        : 'Elevated pollution. Shifting vigorous outdoor workouts indoors and keeping windows closed during peak hours can reduce exposure.',
      vulnerabilityAdjusted: vulnerable,
    };
  }

  if (metric <= 120 * factor) {
    return {
      level: 'high',
      label: 'High Pollution',
      summary:
        'High particulate concentration. Minimize prolonged outdoor exertion, keep indoor air as clean as possible, and use comparatively lower-pollution windows for essential trips.',
      vulnerabilityAdjusted: vulnerable,
    };
  }

  return {
    level: 'very_high',
    label: 'Severe / Very High',
    summary:
      'Severe particulate levels modeled. Prioritize indoor activities, avoid unnecessary outdoor exposure, eliminate indoor smoke sources, and follow conservative precautions.',
    vulnerabilityAdjusted: vulnerable,
  };
}

export function determineDominantPollutant(current: CurrentAirQuality): string | null {
  // Compare pollutants relative to WHO 24-hour / short-term guideline reference points
  const candidates: Array<{ name: string; ratio: number }> = [];

  if (current.pm2_5 !== null) {
    candidates.push({ name: 'PM2.5 (Fine particulates)', ratio: current.pm2_5 / 15 });
  }
  if (current.pm10 !== null) {
    candidates.push({ name: 'PM10 (Coarse particulates)', ratio: current.pm10 / 45 });
  }
  if (current.nitrogen_dioxide !== null) {
    candidates.push({ name: 'NO₂ (Nitrogen dioxide)', ratio: current.nitrogen_dioxide / 25 });
  }
  if (current.ozone !== null) {
    candidates.push({ name: 'O₃ (Ozone)', ratio: current.ozone / 100 });
  }
  if (current.sulphur_dioxide !== null) {
    candidates.push({ name: 'SO₂ (Sulphur dioxide)', ratio: current.sulphur_dioxide / 40 });
  }
  if (current.carbon_monoxide !== null) {
    candidates.push({ name: 'CO (Carbon monoxide)', ratio: current.carbon_monoxide / 4000 });
  }

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => b.ratio - a.ratio);
  return candidates[0].name;
}

export function findCurrentHourIndex(hourly: HourlyAirQualityPoint[], currentTimeIso: string): number {
  if (hourly.length === 0) return -1;
  const currentHourPrefix = currentTimeIso.slice(0, 13); // "YYYY-MM-DDTHH"
  const exactIdx = hourly.findIndex((pt) => pt.time.startsWith(currentHourPrefix));
  if (exactIdx !== -1) return exactIdx;
  return 0;
}

/**
 * Computes a 6-hour forward PM2.5 trend from the hourly forecast.
 * Compares the average of the current 2-hour window to the average of the next 6 hours.
 * Returns 'improving', 'worsening', 'steady', or 'insufficient_data'.
 *
 * @param hourly       - Full hourly forecast array
 * @param currentIndex - Index of the current hour in the hourly array
 */
export function computeForecastTrend(
  hourly: HourlyAirQualityPoint[],
  currentIndex: number
): { trend: ForecastTrend; explanation: string } {
  if (hourly.length === 0 || currentIndex < 0) {
    return {
      trend: 'insufficient_data',
      explanation: 'Hourly forecast data is unavailable to determine a trend.',
    };
  }

  const currentSlice = hourly
    .slice(currentIndex, currentIndex + 2)
    .map((p) => p.pm2_5)
    .filter((v): v is number => v !== null);

  const futureSlice = hourly
    .slice(currentIndex + 2, currentIndex + 8)
    .map((p) => p.pm2_5)
    .filter((v): v is number => v !== null);

  if (currentSlice.length === 0 || futureSlice.length === 0) {
    return {
      trend: 'insufficient_data',
      explanation: 'Insufficient upcoming hourly PM2.5 points to calculate a trend.',
    };
  }

  const currentAvg = currentSlice.reduce((a, b) => a + b, 0) / currentSlice.length;
  const futureAvg = futureSlice.reduce((a, b) => a + b, 0) / futureSlice.length;

  if (currentAvg === 0 && futureAvg === 0) {
    return {
      trend: 'steady',
      explanation: 'Modeled PM2.5 levels are expected to remain steady over the next 6 hours.',
    };
  }

  const diff = futureAvg - currentAvg;
  const relativeChange = currentAvg > 0 ? diff / currentAvg : 0;

  if (diff <= -5 || relativeChange <= -0.15) {
    return {
      trend: 'improving',
      explanation: `Modeled PM2.5 is projected to ease over the next 6 hours (from ~${Math.round(currentAvg)} to ~${Math.round(futureAvg)} µg/m³).`,
    };
  }

  if (diff >= 5 || relativeChange >= 0.15) {
    return {
      trend: 'worsening',
      explanation: `Modeled PM2.5 is projected to rise over the next 6 hours (from ~${Math.round(currentAvg)} to ~${Math.round(futureAvg)} µg/m³).`,
    };
  }

  return {
    trend: 'steady',
    explanation: `Modeled PM2.5 is projected to stay relatively steady (~${Math.round(currentAvg)}–${Math.round(futureAvg)} µg/m³) over the next 6 hours.`,
  };
}

/**
 * Assembles a full AirQualityInterpretation from raw AirQualityData and an optional user profile.
 * Includes dominant pollutant, AQI standard (US EPA or European), 6-hour trend, and
 * vulnerability note when household members with health sensitivity are present.
 *
 * @param data    - Normalized air quality data from Open-Meteo
 * @param profile - Optional user profile; if present, vulnerability adjustments are applied
 * @returns AirQualityInterpretation ready for display on the Today page
 */
export function interpretAirQuality(
  data: AirQualityData,
  profile?: UserProfile | null
): AirQualityInterpretation {
  const category = categorizeAirQuality(data.current.pm2_5, data.current.pm10, profile);
  const dominantPollutant = determineDominantPollutant(data.current);
  const currentIdx = findCurrentHourIndex(data.hourly, data.current.time);
  const { trend, explanation } = computeForecastTrend(data.hourly, currentIdx);

  let aqiStandardLabel: string | null = null;
  let aqiValue: number | null = null;

  if (data.current.us_aqi !== null) {
    aqiStandardLabel = 'US EPA AQI (Open-Meteo modeled)';
    aqiValue = Math.round(data.current.us_aqi);
  } else if (data.current.european_aqi !== null) {
    aqiStandardLabel = 'European AQI (Open-Meteo modeled)';
    aqiValue = Math.round(data.current.european_aqi);
  }

  const vulnerabilityNote = category.vulnerabilityAdjusted
    ? 'Recommendations are adjusted more conservatively for children, older adults, or respiratory-sensitive household members. This is environmental guidance, not medical advice.'
    : null;

  return {
    level: category.level,
    label: category.label,
    summary: category.summary,
    dominantPollutant,
    aqiStandardLabel,
    aqiValue,
    trend,
    trendExplanation: explanation,
    vulnerabilityAdjusted: category.vulnerabilityAdjusted,
    vulnerabilityNote,
  };
}
