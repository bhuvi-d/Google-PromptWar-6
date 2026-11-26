import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  categorizeAirQuality,
  computeForecastTrend,
  determineDominantPollutant,
  interpretAirQuality,
} from '../src/lib/air-quality/interpretation';
import {
  DEFAULT_LOCATION,
  normalizeOpenMeteoResponse,
} from '../src/lib/air-quality/open-meteo';
import {
  generateDailyRecommendations,
  generateIndoorRescueRecommendations,
} from '../src/lib/recommendations/engine';
import {
  calculateRoutineExposureProxy,
  compareRoutines,
} from '../src/lib/simulator/exposure';
import { planBestTimeTo } from '../src/lib/forecast/best-time';
import {
  generateAiResponse,
  generateDeterministicFallbackReply,
} from '../src/lib/ai/assistant';
import { createDefaultProfile } from '../src/lib/profile/defaults';
import { AirQualityData, HourlyAirQualityPoint } from '../src/types/airwise';

function makeHourlySeries(pm25Values: (number | null)[]): HourlyAirQualityPoint[] {
  return pm25Values.map((pm25, i) => {
    const hour = String(i % 24).padStart(2, '0');
    return {
      time: `2026-11-26T${hour}:00`,
      hourLabel: `${hour}:00`,
      pm2_5: pm25,
      pm10: pm25 !== null ? pm25 * 1.6 : null,
      ozone: 32,
      nitrogen_dioxide: 40,
      sulphur_dioxide: 12,
      carbon_monoxide: 900,
      us_aqi: pm25 !== null ? Math.round(pm25 * 2.2) : null,
      european_aqi: pm25 !== null ? Math.round(pm25 * 1.4) : null,
    };
  });
}

function makeSampleAirQuality(pm25Values: (number | null)[], currentHour = 7): AirQualityData {
  const hourly = makeHourlySeries(pm25Values);
  const curr = hourly[currentHour] ?? hourly[0];
  return {
    location: DEFAULT_LOCATION,
    timezone: 'Asia/Kolkata',
    timezoneAbbreviation: 'IST',
    elevation: 216,
    current: {
      time: curr.time,
      pm2_5: curr.pm2_5,
      pm10: curr.pm10,
      ozone: curr.ozone,
      nitrogen_dioxide: curr.nitrogen_dioxide,
      sulphur_dioxide: curr.sulphur_dioxide,
      carbon_monoxide: curr.carbon_monoxide,
      us_aqi: curr.us_aqi,
      european_aqi: curr.european_aqi,
    },
    hourly,
    metadata: {
      provider: 'Open-Meteo Air Quality API (CAMS Atmospheric Model)',
      modelNote: 'Modeled atmospheric forecast',
      isForecastBased: true,
      fetchedAt: '2026-11-26T07:00:00Z',
    },
  };
}

describe('Air Quality Categorization & Interpretation', () => {
  it('categorizes PM2.5 levels accurately and applies conservative thresholds for vulnerable households', () => {
    const standard = categorizeAirQuality(32, 60, createDefaultProfile());
    assert.equal(standard.level, 'moderate');
    assert.equal(standard.vulnerabilityAdjusted, false);

    const sensitiveProfile = createDefaultProfile();
    sensitiveProfile.household.hasChildren = true;
    const adjusted = categorizeAirQuality(32, 60, sensitiveProfile);
    assert.equal(adjusted.level, 'elevated');
    assert.equal(adjusted.vulnerabilityAdjusted, true);
  });

  it('handles missing PM2.5 and PM10 data without inventing values', () => {
    const missing = categorizeAirQuality(null, null);
    assert.equal(missing.level, 'unavailable');
    assert.equal(missing.label, 'Data unavailable');
  });

  it('determines dominant pollutant and handles all-null pollutants', () => {
    const data = makeSampleAirQuality([140, 130, 120]);
    const dom = determineDominantPollutant(data.current);
    assert.ok(dom && dom.includes('PM2.5'));

    const emptyDominant = determineDominantPollutant({
      time: '2026-11-26T07:00',
      pm2_5: null,
      pm10: null,
      ozone: null,
      nitrogen_dioxide: null,
      sulphur_dioxide: null,
      carbon_monoxide: null,
      us_aqi: null,
      european_aqi: null,
    });
    assert.equal(emptyDominant, null);
  });

  it('computes improving, worsening, and insufficient trends', () => {
    const improving = computeForecastTrend(
      makeHourlySeries([120, 115, 80, 70, 60, 55, 50, 45]),
      0
    );
    assert.equal(improving.trend, 'improving');

    const worsening = computeForecastTrend(
      makeHourlySeries([40, 45, 70, 85, 95, 110, 120, 130]),
      0
    );
    assert.equal(worsening.trend, 'worsening');

    const insufficient = computeForecastTrend(makeHourlySeries([50, null, null, null]), 0);
    assert.equal(insufficient.trend, 'insufficient_data');
  });

  it('normalizes Open-Meteo response and throws on API error payload', () => {
    assert.throws(
      () =>
        normalizeOpenMeteoResponse(
          { error: true, reason: 'Invalid coordinates' },
          DEFAULT_LOCATION
        ),
      /Invalid coordinates/
    );

    const normalized = normalizeOpenMeteoResponse(
      {
        timezone: 'Asia/Kolkata',
        current: { time: '2026-11-26T07:00', pm2_5: 95.44, pm10: null },
        hourly: { time: ['2026-11-26T07:00'], pm2_5: [95.44], pm10: [null] },
      },
      DEFAULT_LOCATION
    );
    assert.equal(normalized.current.pm2_5, 95.4);
    assert.equal(normalized.current.pm10, null);
    assert.equal(normalized.metadata.isForecastBased, true);
  });
});

describe('Deterministic Recommendation Engine', () => {
  it('shifts outdoor exercise when a cleaner non-work hour is available', () => {
    const profile = createDefaultProfile();
    profile.routine.outdoorExerciseTime = '07:00';
    profile.routine.outdoorExerciseDurationMinutes = 30;
    profile.routine.workStartTime = '09:00';
    profile.routine.workEndTime = '17:00';

    const values = Array.from({ length: 24 }, (_, h) => (h === 18 ? 35 : 140));
    const data = makeSampleAirQuality(values, 7);
    const interp = interpretAirQuality(data, profile);
    const recs = generateDailyRecommendations(data, interp, profile);

    const shiftRec = recs.find((r) => r.id === 'schedule-shift-exercise');
    assert.ok(shiftRec);
    assert.ok(shiftRec.when.includes('18:00'));
  });

  it('skips commute recommendations for work-from-home / no-commute profiles', () => {
    const profile = createDefaultProfile();
    profile.lifestyle = 'work_from_home';
    profile.routine.commuteType = 'none';
    profile.routine.commuteDurationMinutes = 0;

    const data = makeSampleAirQuality(Array(24).fill(110), 7);
    const interp = interpretAirQuality(data, profile);
    const recs = generateDailyRecommendations(data, interp, profile);

    assert.equal(
      recs.find((r) => r.category === 'commute'),
      undefined
    );
  });

  it('respects zero-cost budget and avoids recommending purifier purchases', () => {
    const profile = createDefaultProfile();
    profile.preferences.budgetLevel = 'zero_cost';
    profile.home.hasAirPurifier = false;

    const data = makeSampleAirQuality(Array(24).fill(120), 7);
    const interp = interpretAirQuality(data, profile);
    const indoor = generateIndoorRescueRecommendations(data, interp, profile);

    const zeroCostRec = indoor.find((r) => r.id === 'indoor-budget-zero-cost');
    assert.ok(zeroCostRec);
    assert.equal(zeroCostRec.difficultyOrCost, 'Free');
  });
});

describe('Routine Comparison & Exposure Proxy Simulator', () => {
  it('calculates exposure proxy = sum(PM2.5 * hours) and difference accurately', () => {
    const hourly = makeHourlySeries([100, 40]);
    const res = compareRoutines(
      'Morning jog (1 hr at 00:00)',
      [{ label: 'Jog', hourIndex: 0, durationHours: 1, isIndoor: false }],
      'Evening walk (1 hr at 01:00)',
      [{ label: 'Walk', hourIndex: 1, durationHours: 1, isIndoor: false }],
      hourly
    );

    assert.equal(res.valid, true);
    assert.equal(res.originalProxy, 100);
    assert.equal(res.alternativeProxy, 40);
    assert.equal(res.absoluteDifference, -60);
    assert.equal(res.relativePercentDifference, -60);
  });

  it('handles division-by-zero safely when original proxy is 0', () => {
    const hourly = makeHourlySeries([0, 20]);
    const res = compareRoutines(
      'Indoor',
      [{ label: 'Indoor', hourIndex: 0, durationHours: 1, isIndoor: true }],
      'Outdoor',
      [{ label: 'Outdoor', hourIndex: 1, durationHours: 1, isIndoor: false }],
      hourly
    );

    assert.equal(res.valid, true);
    assert.equal(res.originalProxy, 0);
    assert.equal(res.relativePercentDifference, null);
  });

  it('fails gracefully when required forecast PM2.5 value is missing', () => {
    const hourly = makeHourlySeries([null, 50]);
    const proxy = calculateRoutineExposureProxy(
      [{ label: 'Morning walk', hourIndex: 0, durationHours: 0.5, isIndoor: false }],
      hourly
    );
    assert.equal(proxy.proxy, null);
    assert.ok(proxy.missingReason && proxy.missingReason.includes('missing'));
  });
});

describe('Best Time To Planner & AI Fallback', () => {
  it('reports no favorable window when all daytime hours exceed threshold', () => {
    const data = makeSampleAirQuality(Array(24).fill(180), 7);
    const plan = planBestTimeTo('children_outside', data.hourly, data.current.time);
    assert.equal(plan.hasFavorableWindow, false);
    assert.ok(plan.indoorAlternative.length > 10);
  });

  it('uses deterministic fallback mode when no AI API key is configured', async () => {
    const prevGemini = process.env.GEMINI_API_KEY;
    const prevOpenAi = process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;

    const data = makeSampleAirQuality(Array(24).fill(110), 7);
    const profile = createDefaultProfile();
    const res = await generateAiResponse('Should I go for a run now?', data, profile);

    assert.equal(res.mode, 'deterministic_fallback');
    assert.ok(res.answer.includes('Delhi'));
    assert.ok(res.answer.includes('110'));

    const fallbackText = generateDeterministicFallbackReply(
      'When should I open my windows today?',
      data,
      profile
    );
    assert.ok(fallbackText.length > 20);

    if (prevGemini) process.env.GEMINI_API_KEY = prevGemini;
    if (prevOpenAi) process.env.OPENAI_API_KEY = prevOpenAi;
  });
});
