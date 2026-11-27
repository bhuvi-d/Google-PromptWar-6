import {
  AirQualityData,
  AirQualityInterpretation,
  Recommendation,
  UserProfile,
} from '../../types/airwise';
import { interpretAirQuality } from '../air-quality/interpretation';
import {
  generateDailyRecommendations,
  generateIndoorRescueRecommendations,
} from '../recommendations/engine';
import { planBestTimeTo } from '../forecast/best-time';

export interface AssembledAiContext {
  locationLabel: string;
  currentSummary: string;
  pm2_5: number | null;
  pm10: number | null;
  aqiLabel: string | null;
  trendExplanation: string;
  profileSummary: string;
  topRecommendations: Recommendation[];
  bestWalkWindow: string;
  bestVentilationWindow: string;
}

export function assembleAssistantContext(
  data: AirQualityData,
  profile: UserProfile
): {
  interpretation: AirQualityInterpretation;
  dailyRecs: Recommendation[];
  indoorRecs: Recommendation[];
  context: AssembledAiContext;
} {
  const interpretation = interpretAirQuality(data, profile);
  const dailyRecs = generateDailyRecommendations(data, interpretation, profile);
  const indoorRecs = generateIndoorRescueRecommendations(data, interpretation, profile);
  const walkPlan = planBestTimeTo('walk', data.hourly, data.current.time, profile);
  const ventPlan = planBestTimeTo('ventilate_home', data.hourly, data.current.time, profile);

  const vulnerableGroups: string[] = [];
  if (profile.household.hasChildren) vulnerableGroups.push('children');
  if (profile.household.hasElderly) vulnerableGroups.push('older adults');
  if (profile.household.hasRespiratorySensitive) vulnerableGroups.push('respiratory-sensitive members');

  const profileSummary = [
    `Lifestyle: ${profile.lifestyle.replace(/_/g, ' ')}`,
    `Household size: ${profile.household.membersCount}${
      vulnerableGroups.length > 0 ? ` (includes ${vulnerableGroups.join(', ')})` : ''
    }`,
    `Commute: ${profile.routine.commuteDurationMinutes} min via ${profile.routine.commuteType.replace(/_/g, ' ')} around ${profile.routine.workStartTime} & ${profile.routine.workEndTime}`,
    `Exercise: ${profile.routine.outdoorExerciseDurationMinutes} min at ${profile.routine.outdoorExerciseTime}`,
    `Home: ${profile.home.homeType}, air purifier: ${profile.home.hasAirPurifier ? 'yes' : 'no'}, exhaust: ${profile.home.hasExhaustVentilation ? 'yes' : 'no'}, budget: ${profile.preferences.budgetLevel.replace(/_/g, ' ')}`,
  ].join(' | ');

  return {
    interpretation,
    dailyRecs,
    indoorRecs,
    context: {
      locationLabel: `${data.location.name}, ${data.location.country}`,
      currentSummary: `${interpretation.label} — ${interpretation.summary}`,
      pm2_5: data.current.pm2_5,
      pm10: data.current.pm10,
      aqiLabel:
        interpretation.aqiValue !== null && interpretation.aqiStandardLabel
          ? `${interpretation.aqiValue} (${interpretation.aqiStandardLabel})`
          : null,
      trendExplanation: interpretation.trendExplanation,
      profileSummary,
      topRecommendations: [...dailyRecs, ...indoorRecs].slice(0, 6),
      bestWalkWindow: walkPlan.headline,
      bestVentilationWindow: ventPlan.headline,
    },
  };
}

/**
 * Deterministic template responder used when no AI provider key is configured
 * or when an upstream AI call fails. Never invents readings or claims AI generation.
 */
export function generateDeterministicFallbackReply(
  question: string,
  data: AirQualityData,
  profile: UserProfile
): string {
  const q = question.toLowerCase();
  const { interpretation, dailyRecs, indoorRecs, context } = assembleAssistantContext(
    data,
    profile
  );

  const pm25Text =
    data.current.pm2_5 !== null ? `${data.current.pm2_5} µg/m³` : 'currently unavailable';
  const pm10Text =
    data.current.pm10 !== null ? `${data.current.pm10} µg/m³` : 'currently unavailable';

  if (q.includes('run') || q.includes('jog') || q.includes('exercise') || q.includes('walk')) {
    const exPlan = planBestTimeTo('outdoor_exercise', data.hourly, data.current.time, profile);
    const exRec = dailyRecs.find((r) => r.category === 'exercise');
    return [
      `Based on modeled Open-Meteo data for **${context.locationLabel}**, current PM2.5 is **${pm25Text}** (${interpretation.label}).`,
      ``,
      exRec
        ? `**Recommendation:** ${exRec.what} (${exRec.why})`
        : `**Forecast guidance:** ${exPlan.headline}. ${exPlan.explanation}`,
      ``,
      `**Alternative:** ${exPlan.indoorAlternative}`,
    ].join('\n');
  }

  if (q.includes('window') || q.includes('ventilat') || q.includes('open')) {
    const ventPlan = planBestTimeTo('ventilate_home', data.hourly, data.current.time, profile);
    const ventRec = dailyRecs.find((r) => r.category === 'ventilation');
    return [
      `For **${context.locationLabel}** (current PM2.5: **${pm25Text}**):`,
      ``,
      ventRec ? `**Ventilation plan:** ${ventRec.what}` : `**Forecast check:** ${ventPlan.headline}`,
      ``,
      `**Why:** ${ventRec ? ventRec.why : ventPlan.explanation}`,
      ``,
      `**If outdoor air stays hazy:** ${ventPlan.indoorAlternative}`,
    ].join('\n');
  }

  if (
    q.includes('commute') ||
    q.includes('travel') ||
    q.includes('bus') ||
    q.includes('college') ||
    q.includes('office') ||
    q.includes('work')
  ) {
    const commuteRec = dailyRecs.find((r) => r.category === 'commute');
    return [
      `For your commute in **${context.locationLabel}** (current PM2.5: **${pm25Text}**, PM10: **${pm10Text}**):`,
      ``,
      commuteRec
        ? `**What to do:** ${commuteRec.what}\n\n**Why:** ${commuteRec.why}\n\n**Alternative:** ${commuteRec.alternative}`
        : `Keep transit time near busy roads brief, wait away from idling traffic, and wear a well-fitting N95/KN95 mask if walking along main roads.`,
    ].join('\n');
  }

  if (
    q.includes('purifier') ||
    q.includes('indoor') ||
    q.includes('home') ||
    q.includes('budget') ||
    q.includes('parents') ||
    q.includes('cost')
  ) {
    const topIndoor = indoorRecs.slice(0, 3);
    return [
      `You do not need an expensive purifier to reduce indoor particles in **${context.locationLabel}**. Here are the highest-impact steps tailored to your home:`,
      ``,
      ...topIndoor.map(
        (r, i) => `${i + 1}. **${r.title}** (${r.difficultyOrCost}): ${r.what} — *${r.why}*`
      ),
    ].join('\n');
  }

  if (q.includes('why')) {
    const top = context.topRecommendations[0];
    return top
      ? `**Why "${top.title}" is recommended:** ${top.why} Expected benefit: ${top.expectedBenefit}`
      : `Current modeled PM2.5 in ${context.locationLabel} is ${pm25Text} (${interpretation.label}). ${interpretation.trendExplanation}`;
  }

  // Default: 3 most important things today
  const top3 = context.topRecommendations.slice(0, 3);
  return [
    `**${context.locationLabel} Snapshot:** Modeled PM2.5 is **${pm25Text}** and PM10 is **${pm10Text}** (${interpretation.label}). ${interpretation.trendExplanation}`,
    ``,
    `**Top 3 actions for your household today:**`,
    ...top3.map((r, i) => `${i + 1}. **${r.title}** — ${r.what} *(Why: ${r.why})*`),
    ``,
    `*Note: These answers are generated from Airwise’s deterministic rule engine using Open-Meteo forecast data (general environmental guidance, not medical advice).*`,
  ].join('\n');
}

export function getConfiguredAiProvider(): 'gemini' | 'openai' | null {
  const pref = (process.env.AI_PROVIDER || 'auto').toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());

  if (pref === 'gemini' && hasGemini) return 'gemini';
  if (pref === 'openai' && hasOpenAi) return 'openai';
  if (pref === 'auto') {
    if (hasGemini) return 'gemini';
    if (hasOpenAi) return 'openai';
  }
  return null;
}

async function callGeminiProvider(systemPrompt: string, question: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nUser question: ${question}` }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 550,
        },
      }),
      signal: AbortSignal.timeout(12000),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    throw new Error('Empty Gemini response');
  }
  return text;
}

async function callOpenAiProvider(systemPrompt: string, question: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY!.trim();
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.3,
      max_tokens: 550,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`OpenAI API HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error('Empty OpenAI response');
  }
  return text;
}

/**
 * Generates an answer grounded in live Open-Meteo data and deterministic rules.
 * Uses Gemini or OpenAI when configured, with automatic deterministic fallback.
 */
export async function generateAiResponse(
  question: string,
  data: AirQualityData,
  profile: UserProfile
): Promise<{ answer: string; mode: 'ai' | 'deterministic_fallback'; provider: string }> {
  const provider = getConfiguredAiProvider();
  if (!provider) {
    return {
      answer: generateDeterministicFallbackReply(question, data, profile),
      mode: 'deterministic_fallback',
      provider: 'Airwise Deterministic Engine',
    };
  }

  const { context } = assembleAssistantContext(data, profile);

  const systemPrompt = [
    'You are Airwise, a calm, practical, trustworthy environmental air-quality assistant.',
    'Rules:',
    '- Base every number strictly on the provided Open-Meteo modeled data. Never invent pollution readings or claim live sensor measurements.',
    '- Do not diagnose medical conditions or give clinical advice. Include gentle non-medical framing if vulnerable members are mentioned.',
    '- Explain WHY each suggestion helps, and respect the user budget and schedule.',
    '- Keep responses concise, structured, and actionable.',
    '',
    `Location: ${context.locationLabel}`,
    `Current modeled PM2.5: ${context.pm2_5 ?? 'unavailable'} µg/m³, PM10: ${context.pm10 ?? 'unavailable'} µg/m³`,
    context.aqiLabel ? `AQI: ${context.aqiLabel}` : 'AQI: unavailable',
    `Summary: ${context.currentSummary}`,
    `Trend: ${context.trendExplanation}`,
    `Household & Routine: ${context.profileSummary}`,
    `Best walk window: ${context.bestWalkWindow}`,
    `Best ventilation window: ${context.bestVentilationWindow}`,
    'Deterministic Recommendations:',
    ...context.topRecommendations.map((r) => `- ${r.title}: ${r.what} (Why: ${r.why})`),
  ].join('\n');

  try {
    if (provider === 'gemini') {
      const answer = await callGeminiProvider(systemPrompt, question);
      return { answer, mode: 'ai', provider: 'Gemini' };
    }
    const answer = await callOpenAiProvider(systemPrompt, question);
    return { answer, mode: 'ai', provider: 'OpenAI' };
  } catch {
    return {
      answer: generateDeterministicFallbackReply(question, data, profile),
      mode: 'deterministic_fallback',
      provider: 'Airwise Deterministic Engine (Fallback)',
    };
  }
}
