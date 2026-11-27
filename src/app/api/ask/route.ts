import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserProfileSchema } from '@/types/airwise';
import { defaultAirQualityProvider } from '@/lib/air-quality/open-meteo';
import { generateAiResponse } from '@/lib/ai/assistant';

// Simple per-IP in-memory rate limiter with periodic eviction to prevent memory leaks
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 25;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_MAP_ENTRIES = 200;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size > MAX_MAP_ENTRIES) {
    for (const [key, value] of rateLimitMap.entries()) {
      if (now > value.resetAt) {
        rateLimitMap.delete(key);
      }
    }
  }

  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

const AskRequestSchema = z.object({
  question: z.string().trim().min(2).max(600),
  profile: UserProfileSchema,
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment before asking again.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = AskRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please enter a valid question (2–600 characters) with a valid profile.' },
      { status: 400 }
    );
  }

  try {
    const airQuality = await defaultAirQualityProvider.fetchAirQuality(parsed.data.profile.location);
    const result = await generateAiResponse(
      parsed.data.question,
      airQuality,
      parsed.data.profile
    );
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: 'Unable to retrieve air quality data to answer your question right now.',
      },
      { status: 502 }
    );
  }
}
