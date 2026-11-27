import {
  AirQualityData,
  AirQualityInterpretation,
  HourlyAirQualityPoint,
  Recommendation,
  UserProfile,
} from '../../types/airwise';
import { findCurrentHourIndex, hasVulnerableMember } from '../air-quality/interpretation';

function parseHour(timeStr: string): number {
  const [h] = timeStr.split(':').map(Number);
  return Number.isFinite(h) ? h : 8;
}

function formatHourRange(hour: number): string {
  const start = `${String(hour).padStart(2, '0')}:00`;
  const end = `${String((hour + 1) % 24).padStart(2, '0')}:00`;
  return `${start}–${end}`;
}

/**
 * Finds the hour in the next 24 hours with the lowest modeled PM2.5.
 * Returns null if forecast data is missing.
 */
export function findCleanestUpcomingHour(
  hourly: HourlyAirQualityPoint[],
  currentTimeIso: string,
  allowedHours?: (hourNum: number) => boolean
): HourlyAirQualityPoint | null {
  if (!hourly || hourly.length === 0) return null;
  const startIdx = Math.max(0, findCurrentHourIndex(hourly, currentTimeIso));
  const slice = hourly.slice(startIdx, startIdx + 24);

  let best: HourlyAirQualityPoint | null = null;
  for (const pt of slice) {
    if (pt.pm2_5 === null) continue;
    const hr = parseHour(pt.hourLabel);
    if (allowedHours && !allowedHours(hr)) continue;
    if (!best || pt.pm2_5 < (best.pm2_5 ?? Infinity)) {
      best = pt;
    }
  }
  return best;
}

/**
 * Finds the forecast point matching a specific local hour within the next 24 hours.
 */
export function findHourForecast(
  hourly: HourlyAirQualityPoint[],
  currentTimeIso: string,
  targetHour: number
): HourlyAirQualityPoint | null {
  const startIdx = Math.max(0, findCurrentHourIndex(hourly, currentTimeIso));
  const slice = hourly.slice(startIdx, startIdx + 24);
  return slice.find((pt) => parseHour(pt.hourLabel) === targetHour) ?? null;
}

function buildExerciseRecommendation(
  data: AirQualityData,
  profile: UserProfile,
  vulnerable: boolean,
  isWorkingOutside: boolean,
  workStartH: number,
  workEndH: number
): Recommendation | null {
  const duration = profile.routine.outdoorExerciseDurationMinutes;
  if (duration <= 0) return null;

  const exHour = parseHour(profile.routine.outdoorExerciseTime);
  const exForecast = findHourForecast(data.hourly, data.current.time, exHour);
  const exPm25 = exForecast?.pm2_5 ?? data.current.pm2_5;
  if (exPm25 === null || !(exPm25 > 45 || (vulnerable && exPm25 > 30))) {
    return null;
  }

  const cleanerExHour = findCleanestUpcomingHour(data.hourly, data.current.time, (hr) => {
    if (hr < 6 || hr > 21) return false;
    if (isWorkingOutside && hr >= workStartH && hr < workEndH) return false;
    return true;
  });

  const canShiftToCleaner =
    cleanerExHour &&
    cleanerExHour.pm2_5 !== null &&
    cleanerExHour.pm2_5 < exPm25 * 0.75 &&
    cleanerExHour.pm2_5 <= 55;

  if (canShiftToCleaner && cleanerExHour) {
    const saved = Math.round((exPm25 - (cleanerExHour.pm2_5 ?? exPm25)) * (duration / 60));
    return {
      id: 'schedule-shift-exercise',
      category: 'exercise',
      title: `Shift outdoor exercise to ${cleanerExHour.hourLabel}`,
      what: `Move your ${duration}-minute outdoor session from ${profile.routine.outdoorExerciseTime} to around ${cleanerExHour.hourLabel}.`,
      when: `Around ${cleanerExHour.hourLabel} (outside your ${profile.routine.workStartTime}–${profile.routine.workEndTime} block)`,
      why: `Modeled PM2.5 around ${profile.routine.outdoorExerciseTime} is ~${Math.round(exPm25)} µg/m³, compared to ~${Math.round(cleanerExHour.pm2_5 ?? 0)} µg/m³ at ${cleanerExHour.hourLabel}.`,
      expectedBenefit: `Moves ${duration} minutes of deeper-breathing activity to a comparatively lower-pollution window.`,
      difficultyOrCost: 'Free',
      alternative:
        'If your schedule does not allow shifting, switch to a 25–30 minute indoor stretching or bodyweight routine.',
      priority: 'high',
      outdoorMinutesShifted: duration,
      estimatedProxySaved: Math.max(0, saved),
    };
  }

  const indoorOption =
    profile.preferences.indoorAlternatives[0]?.replace(/_/g, ' ') ||
    'indoor stretching or bodyweight workout';

  return {
    id: 'schedule-indoor-exercise',
    category: 'exercise',
    title: 'Move today’s workout indoors',
    what: `Replace your ${duration}-minute outdoor exercise at ${profile.routine.outdoorExerciseTime} with ${indoorOption}.`,
    when: profile.routine.outdoorExerciseTime,
    why: `Modeled PM2.5 is elevated (~${Math.round(exPm25)} µg/m³) and no substantially cleaner outdoor window is forecast during your free hours.`,
    expectedBenefit: `Avoids ${duration} minutes of elevated outdoor exertion and deeper particle inhalation.`,
    difficultyOrCost: 'Free',
    alternative:
      'If you must step out, keep it to a gentle 10–15 minute walk away from busy roads.',
    priority: 'high',
    outdoorMinutesShifted: duration,
    estimatedProxySaved: Math.round(exPm25 * (duration / 60)),
  };
}

function buildCommuteRecommendation(
  data: AirQualityData,
  profile: UserProfile,
  vulnerable: boolean,
  isHighOrElevated: boolean,
  workStartH: number
): Recommendation | null {
  if (
    profile.routine.commuteType === 'none' ||
    profile.routine.commuteDurationMinutes <= 0 ||
    profile.lifestyle === 'work_from_home'
  ) {
    return null;
  }

  const commuteForecast = findHourForecast(data.hourly, data.current.time, workStartH);
  const commutePm25 = commuteForecast?.pm2_5 ?? data.current.pm2_5;
  if (commutePm25 === null || !(commutePm25 > 35 || vulnerable)) {
    return null;
  }

  const isActiveOpenCommute =
    profile.routine.commuteType === 'walk' ||
    profile.routine.commuteType === 'bicycle_two_wheeler';

  return {
    id: 'commute-exposure-reduction',
    category: 'commute',
    title: isActiveOpenCommute
      ? 'Reduce direct roadside exposure on your commute'
      : 'Protect your commute during peak traffic hours',
    what: isActiveOpenCommute
      ? `Use enclosed public transit or a side-street route instead of walking/cycling along main arterial roads for your ${profile.routine.commuteDurationMinutes}-minute commute.`
      : `Wait in a sheltered spot away from idling buses/traffic and keep car/cab ventilation on recirculate mode during your ${profile.routine.commuteDurationMinutes}-minute trip.`,
    when: `Morning (${profile.routine.workStartTime}) & evening (${profile.routine.workEndTime}) commute`,
    why: `Modeled PM2.5 near your morning commute is ~${Math.round(commutePm25)} µg/m³; roadside exhaust concentrates fine particles close to traffic lanes.`,
    expectedBenefit:
      'Lowers direct exposure to concentrated tailpipe and road-dust plumes during daily transit.',
    difficultyOrCost: isActiveOpenCommute ? 'Low cost' : 'Free',
    alternative:
      'If walking or cycling is unavoidable, wear a well-fitting N95/KN95 respirator and choose quieter residential streets.',
    priority: isHighOrElevated ? 'high' : 'medium',
    outdoorMinutesShifted: isActiveOpenCommute
      ? Math.round(profile.routine.commuteDurationMinutes * 0.5)
      : 0,
  };
}

function buildVentilationRecommendation(
  data: AirQualityData,
  profile: UserProfile
): Recommendation | null {
  const cleanestWindow = findCleanestUpcomingHour(
    data.hourly,
    data.current.time,
    (hr) => hr >= 7 && hr <= 21
  );
  if (!cleanestWindow || cleanestWindow.pm2_5 === null) return null;

  const windowHr = parseHour(cleanestWindow.hourLabel);
  if (cleanestWindow.pm2_5 <= 45) {
    return {
      id: 'ventilation-brief-window',
      category: 'ventilation',
      title: `Brief ventilation window around ${formatHourRange(windowHr)}`,
      what: `Open windows on the non-road-facing side for 10–15 minutes around ${cleanestWindow.hourLabel} to refresh stale indoor air, then close them.`,
      when: formatHourRange(windowHr),
      why: `Forecast data shows ${cleanestWindow.hourLabel} is the comparatively lowest PM2.5 period (~${Math.round(cleanestWindow.pm2_5)} µg/m³) in the next 24 hours.`,
      expectedBenefit: 'Refreshes indoor CO₂ and cooking buildup during the cleanest predicted outdoor window.',
      difficultyOrCost: 'Free',
      alternative: profile.home.windowsFaceBusyRoad
        ? 'Keep road-facing windows sealed and only crack an interior-courtyard or rear window briefly.'
        : 'Use kitchen/bath exhaust fans briefly instead if outdoor haze is visibly thick.',
      priority: 'medium',
    };
  }

  return {
    id: 'ventilation-keep-closed',
    category: 'ventilation',
    title: 'Keep windows closed today',
    what: 'Keep exterior windows and doors closed—especially road-facing ones—and seal obvious under-door gaps with a rolled towel.',
    when: 'All day (no low-pollution outdoor window forecast)',
    why: `Even the cleanest upcoming daytime hour (${cleanestWindow.hourLabel}) is modeled at ~${Math.round(cleanestWindow.pm2_5)} µg/m³ PM2.5, so opening windows would likely bring more particles inside.`,
    expectedBenefit: 'Slows outdoor winter smog infiltration into living and sleeping spaces.',
    difficultyOrCost: 'Free',
    alternative: 'Run an exhaust fan briefly only while actively cooking with lids on.',
    priority: 'high',
  };
}

/**
 * Generates "Your Day, Rewritten" schedule recommendations using
 * real air-quality data, hourly forecast, and user profile/routine.
 */
export function generateDailyRecommendations(
  data: AirQualityData,
  interpretation: AirQualityInterpretation,
  profile: UserProfile
): Recommendation[] {
  const recs: Recommendation[] = [];
  const pm25 = data.current.pm2_5;
  const vulnerable = hasVulnerableMember(profile);
  const isHighOrElevated =
    interpretation.level === 'elevated' ||
    interpretation.level === 'high' ||
    interpretation.level === 'very_high';

  const workStartH = parseHour(profile.routine.workStartTime);
  const workEndH = parseHour(profile.routine.workEndTime);
  const isWorkingOutside =
    profile.lifestyle === 'working_professional' || profile.lifestyle === 'student';

  const exerciseRec = buildExerciseRecommendation(
    data,
    profile,
    vulnerable,
    isWorkingOutside,
    workStartH,
    workEndH
  );
  if (exerciseRec) recs.push(exerciseRec);

  const commuteRec = buildCommuteRecommendation(
    data,
    profile,
    vulnerable,
    isHighOrElevated,
    workStartH
  );
  if (commuteRec) recs.push(commuteRec);

  if (vulnerable && pm25 !== null && pm25 > 25) {
    recs.push({
      id: 'household-vulnerable-precaution',
      category: 'schedule',
      title: 'Keep outdoor time brief for sensitive household members',
      what: 'Limit unstructured outdoor play or sitting outside for children, older adults, or respiratory-sensitive members to short, calm periods.',
      when: 'Throughout today’s elevated PM2.5 hours',
      why: `Current modeled PM2.5 is ${Math.round(pm25)} µg/m³. Children and older adults are more sensitive to fine particulate irritation.`,
      expectedBenefit:
        'Reduces cumulative outdoor exposure opportunity for vulnerable family members without disrupting essential routines.',
      difficultyOrCost: 'Free',
      alternative:
        'Set up indoor quiet games, reading, or light indoor movement; consult a clinician if anyone experiences symptoms.',
      priority: 'high',
    });
  }

  if (profile.routine.regularOutdoorErrands && isHighOrElevated) {
    const cleanerErrand = findCleanestUpcomingHour(data.hourly, data.current.time, (hr) => {
      if (hr < 8 || hr > 20) return false;
      if (isWorkingOutside && hr >= workStartH && hr < workEndH) return false;
      return true;
    });

    recs.push({
      id: 'schedule-combine-errands',
      category: 'schedule',
      title: 'Batch errands into one short trip',
      what: cleanerErrand
        ? `Combine grocery or pharmacy errands into a single 15-minute trip around ${cleanerErrand.hourLabel} rather than multiple trips.`
        : 'Consolidate outdoor errands into one brief trip or use doorstep delivery when practical.',
      when: cleanerErrand ? `Around ${cleanerErrand.hourLabel}` : profile.routine.errandsTime,
      why: `Batching errands cuts repeated outdoor trips during ${interpretation.label.toLowerCase()} conditions.`,
      expectedBenefit: 'Reduces unnecessary outdoor exposure duration while still completing household tasks.',
      difficultyOrCost: 'Free',
      alternative: 'Split errands across household members or defer non-urgent pickups to a cleaner day.',
      priority: 'medium',
      outdoorMinutesShifted: 15,
    });
  }

  const ventilationRec = buildVentilationRecommendation(data, profile);
  if (ventilationRec) recs.push(ventilationRec);

  return recs;
}

function buildCookingRecommendation(profile: UserProfile): Recommendation {
  if (profile.home.hasExhaustVentilation) {
    const highSmoke =
      profile.home.cookingFuelOrHabit === 'high_smoke_frying' ||
      profile.home.cookingFuelOrHabit === 'solid_fuel';
    return {
      id: 'indoor-cooking-exhaust',
      category: 'cooking',
      title: 'Run outdoor-vented exhaust & cover pots while cooking',
      what: 'Turn on your kitchen exhaust fan before heating oil, use pot lids, and avoid high-smoke charring or deep-frying today.',
      when: 'During meal preparation',
      why: highSmoke
        ? 'High-smoke cooking and solid fuels release concentrated fine particles indoors that linger when windows stay closed.'
        : 'Cooking aerosols and gas combustion are major indoor PM2.5 sources when outdoor smog keeps windows shut.',
      expectedBenefit: 'Captures cooking particles at the source before they spread to bedrooms.',
      difficultyOrCost: 'Free',
      alternative: 'Use boiling, steaming, or pressure-cooking methods that generate minimal smoke.',
      priority: 'high',
      indoorSourceReduced: true,
    };
  }

  return {
    id: 'indoor-cooking-low-smoke',
    category: 'cooking',
    title: 'Favor low-smoke cooking methods with lids on',
    what: 'Since you do not have an outdoor-vented exhaust fan, cover pans with lids and prefer steaming, boiling, or pressure cooking.',
    when: 'During meal preparation',
    why: 'Without exhaust ventilation, indoor cooking smoke accumulates rapidly on high-smog days.',
    expectedBenefit: 'Minimizes indoor particle spikes without needing new appliances.',
    difficultyOrCost: 'Free',
    alternative: 'If frying is necessary, keep a nearby rear window slightly ajar for 10 minutes if outdoor PM2.5 is not severe.',
    priority: 'high',
    indoorSourceReduced: true,
  };
}

function buildBudgetUpgradeRecommendation(profile: UserProfile): Recommendation {
  if (profile.home.hasAirPurifier) {
    return {
      id: 'indoor-purifier-placement',
      category: 'budget_upgrade',
      title: 'Run your air purifier in the occupied bedroom with doors shut',
      what: 'Keep your existing air purifier on medium/auto in the room where household members spend the most hours (especially sleeping), with doors and windows closed.',
      when: 'Evening through morning',
      why: 'Running a purifier in a closed room maximizes air exchanges per hour compared to an open apartment.',
      expectedBenefit: 'Gets the most particle-capture efficiency from equipment you already own.',
      difficultyOrCost: 'Free',
      alternative: 'Check the pre-filter weekly and gently vacuum or rinse it (if washable) to maintain airflow.',
      priority: 'medium',
    };
  }

  if (profile.preferences.budgetLevel === 'zero_cost') {
    return {
      id: 'indoor-budget-zero-cost',
      category: 'budget_upgrade',
      title: 'Create one "cleaner-air" sleeping room using zero-cost steps',
      what: 'Concentrate your family’s evening time in one interior bedroom with closed doors, damp-mopped floors, and zero indoor smoke.',
      when: 'Evening and overnight',
      why: 'Without an air purifier, isolating one low-leakage room keeps sleeping air noticeably calmer than open living areas.',
      expectedBenefit: 'Uses a zero-cost spatial strategy to protect overnight rest.',
      difficultyOrCost: 'Free',
      alternative: 'When budget allows (~$15–$25), weather-stripping tape on bedroom doors/windows is a high-value first step.',
      priority: 'medium',
    };
  }

  return {
    id: 'indoor-budget-diy-safety',
    category: 'budget_upgrade',
    title: 'Low-cost filtration & weather-stripping options',
    what: 'Seal bedroom window gaps with foam weather-stripping (~$5–$10). If considering a DIY box-fan + MERV-13 filter setup, use only a modern UL-listed fan with intact thermal fuse and never block motor vents.',
    when: 'Weekend home prep',
    why: 'Targeted sealing reduces infiltration; properly built MERV-13 box-fan filters can capture particulates at a fraction of commercial purifier cost.',
    expectedBenefit: 'Offers a budget-conscious way to reduce indoor suspended particles.',
    difficultyOrCost: 'Low cost',
    alternative:
      'Safety note: Never modify electrical wiring, tape over fan motor housing, or leave a DIY fan unattended overnight. If budget permits, a certified True HEPA purifier sized for one bedroom is the simplest option.',
    priority: 'medium',
  };
}

/**
 * Generates personalized "Indoor Air Rescue" recommendations across all 5 categories.
 */
export function generateIndoorRescueRecommendations(
  _data: AirQualityData,
  interpretation: AirQualityInterpretation,
  profile: UserProfile
): Recommendation[] {
  const recs: Recommendation[] = [];
  const isPolluted =
    interpretation.level === 'elevated' ||
    interpretation.level === 'high' ||
    interpretation.level === 'very_high';

  recs.push({
    id: 'indoor-damp-cleaning',
    category: 'indoor_particle',
    title: 'Switch from dry sweeping to damp mopping & dusting',
    what: 'Use a damp microfiber cloth on surfaces and a damp mop on floors instead of dry brooms or feather dusters.',
    when: 'Daily cleaning routine',
    why: 'Dry sweeping re-suspends settled fine dust and soot back into breathing height, whereas damp cleaning traps particles.',
    expectedBenefit: 'Reduces indoor re-suspended particulate matter at zero cost.',
    difficultyOrCost: 'Free',
    alternative: 'If using a vacuum, ensure it has a clean bag/filter and ventilate only if outdoor forecast is favorable.',
    priority: isPolluted ? 'high' : 'medium',
    indoorSourceReduced: true,
  });

  recs.push(buildCookingRecommendation(profile));

  const activeSmokeSources = profile.home.indoorSmokeSources.filter((s) => s !== 'none');
  if (activeSmokeSources.length > 0 || isPolluted) {
    const sourceText =
      activeSmokeSources.length > 0
        ? activeSmokeSources.map((s) => s.replace(/_/g, ' ')).join(', ')
        : 'incense, candles, or mosquito coils';
    recs.push({
      id: 'indoor-smoke-alternatives',
      category: 'smoke_fragrance',
      title: 'Pause indoor combustion sources today',
      what: `Take a break from burning ${sourceText} indoors while outdoor air quality is ${interpretation.label.toLowerCase()}.`,
      when: 'Today and during poor-air evenings',
      why: 'Indoor combustion adds fine particulate matter directly into closed rooms, compounding outdoor smog infiltration.',
      expectedBenefit: 'Eliminates an avoidable indoor particle source.',
      difficultyOrCost: 'Free',
      alternative:
        'Try electric essential-oil diffusers (water-based, no flame) or plug-in/net mosquito protection instead of coils.',
      priority: activeSmokeSources.length > 0 ? 'high' : 'medium',
      indoorSourceReduced: true,
    });
  }

  if (profile.home.windowsFaceBusyRoad) {
    recs.push({
      id: 'indoor-seal-road-windows',
      category: 'ventilation',
      title: 'Buffer road-facing windows during traffic peaks',
      what: 'Keep curtains/blinds drawn and place a dampened or rolled towel along leaky window sills facing the busy road.',
      when: 'Morning (07:30–10:30) and evening (17:30–21:30) traffic peaks',
      why: 'Homes facing busy roads experience higher coarse and fine particle infiltration during rush hours.',
      expectedBenefit: 'Reduces draft-driven dust and exhaust seepage at zero cost.',
      difficultyOrCost: 'Free',
      alternative: 'Use adhesive foam weather-stripping tape on loose window frames as a low-cost upgrade.',
      priority: 'medium',
    });
  }

  recs.push(buildBudgetUpgradeRecommendation(profile));

  return recs;
}
