import {
  HourlyAirQualityPoint,
  RoutineComparisonResult,
  RoutineSegment,
} from '../../types/airwise';

export const EXPOSURE_LIMITATIONS = [
  'This is a simplified comparison metric (PM2.5 µg/m³ × outdoor hours) and does not represent actual inhaled dose.',
  'It does not account for breathing rate during exercise, mask filtration efficiency, indoor infiltration, or individual physiology.',
  'It is not a clinical or medical risk estimate.',
  'Lower proxy values indicate lower modeled outdoor PM2.5 exposure opportunity for the specific scenario.',
];

/**
 * Calculates Exposure Proxy = Sum(PM2.5 concentration × duration of outdoor exposure in hours).
 * Indoor segments contribute 0 to the outdoor exposure proxy (clearly noted as outdoor-only proxy).
 * Returns null if any required outdoor hour has missing PM2.5 forecast data.
 */
export function calculateRoutineExposureProxy(
  segments: RoutineSegment[],
  hourly: HourlyAirQualityPoint[]
): { proxy: number | null; missingReason?: string } {
  if (!segments || segments.length === 0) {
    return { proxy: 0 };
  }

  let total = 0;
  for (const seg of segments) {
    if (seg.durationHours < 0 || !Number.isFinite(seg.durationHours)) {
      return { proxy: null, missingReason: 'Duration must be a valid non-negative number.' };
    }
    if (seg.isIndoor || seg.durationHours === 0) {
      continue;
    }
    const point = hourly[seg.hourIndex];
    if (!point || point.pm2_5 === null || !Number.isFinite(point.pm2_5)) {
      return {
        proxy: null,
        missingReason: `PM2.5 forecast data is missing for "${seg.label}". Comparison cannot be calculated reliably.`,
      };
    }
    total += point.pm2_5 * seg.durationHours;
  }

  return { proxy: Math.round(total * 10) / 10 };
}

/**
 * Compares two daily routines by their modeled outdoor PM2.5 exposure proxy.
 * Both routines must have valid PM2.5 forecast data for every outdoor segment.
 * Returns a RoutineComparisonResult with absolute/relative difference and explanation.
 *
 * @param originalLabel      - Human-readable label for the user's current routine
 * @param originalSegments   - Activity segments for the original routine
 * @param alternativeLabel   - Human-readable label for the proposed alternative
 * @param alternativeSegments - Activity segments for the alternative routine
 * @param hourly             - Hourly air quality forecast array from Open-Meteo
 * @returns RoutineComparisonResult with proxies, difference, explanation, and limitations
 */
export function compareRoutines(
  originalLabel: string,
  originalSegments: RoutineSegment[],
  alternativeLabel: string,
  alternativeSegments: RoutineSegment[],
  hourly: HourlyAirQualityPoint[]
): RoutineComparisonResult {
  const orig = calculateRoutineExposureProxy(originalSegments, hourly);
  const alt = calculateRoutineExposureProxy(alternativeSegments, hourly);

  if (orig.proxy === null || alt.proxy === null) {
    return {
      valid: false,
      errorMessage:
        orig.missingReason ||
        alt.missingReason ||
        'Required forecast data is missing for one or both routines.',
      originalLabel,
      alternativeLabel,
      originalProxy: orig.proxy,
      alternativeProxy: alt.proxy,
      absoluteDifference: null,
      relativePercentDifference: null,
      explanation: 'Comparison unavailable due to missing hourly PM2.5 forecast values.',
      limitations: EXPOSURE_LIMITATIONS,
    };
  }

  const absoluteDifference = Math.round((alt.proxy - orig.proxy) * 10) / 10;

  // Guard against division by zero
  let relativePercentDifference: number | null = null;
  if (orig.proxy > 0) {
    relativePercentDifference = Math.round(((alt.proxy - orig.proxy) / orig.proxy) * 100);
  }

  let explanation = '';
  if (absoluteDifference < 0) {
    const saved = Math.abs(absoluteDifference);
    explanation = `Switching from "${originalLabel}" to "${alternativeLabel}" lowers your modeled outdoor PM2.5 exposure opportunity by ${saved} µg/m³·hr${
      relativePercentDifference !== null ? ` (${Math.abs(relativePercentDifference)}% lower proxy)` : ''
    }.`;
  } else if (absoluteDifference > 0) {
    explanation = `"${alternativeLabel}" has a higher modeled outdoor exposure proxy (+${absoluteDifference} µg/m³·hr) than "${originalLabel}" because the selected hour or duration has higher predicted PM2.5.`;
  } else {
    explanation = 'Both routines have the same modeled outdoor PM2.5 exposure proxy.';
  }

  return {
    valid: true,
    originalLabel,
    alternativeLabel,
    originalProxy: orig.proxy,
    alternativeProxy: alt.proxy,
    absoluteDifference,
    relativePercentDifference,
    explanation,
    limitations: EXPOSURE_LIMITATIONS,
  };
}
