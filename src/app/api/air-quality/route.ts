import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  DEFAULT_LOCATION,
  defaultAirQualityProvider,
} from '@/lib/air-quality/open-meteo';
import { LocationSchema } from '@/types/airwise';

const QuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  name: z.string().min(1).max(120).optional(),
  country: z.string().min(1).max(120).optional(),
  source: z.enum(['search', 'geolocation', 'default']).optional(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    lat: searchParams.get('lat') ?? DEFAULT_LOCATION.latitude,
    lon: searchParams.get('lon') ?? DEFAULT_LOCATION.longitude,
    name: searchParams.get('name') ?? DEFAULT_LOCATION.name,
    country: searchParams.get('country') ?? DEFAULT_LOCATION.country,
    source: searchParams.get('source') ?? DEFAULT_LOCATION.source,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid coordinates or location parameters.' },
      { status: 400 }
    );
  }

  const locationParsed = LocationSchema.safeParse({
    name: parsed.data.name ?? 'Selected Location',
    country: parsed.data.country ?? 'Unknown',
    latitude: parsed.data.lat,
    longitude: parsed.data.lon,
    source: parsed.data.source ?? 'default',
  });

  if (!locationParsed.success) {
    return NextResponse.json(
      { error: 'Invalid location parameters.' },
      { status: 400 }
    );
  }

  const location = locationParsed.data;

  try {
    const data = await defaultAirQualityProvider.fetchAirQuality(location);
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to reach air quality data provider.';
    return NextResponse.json(
      {
        error: 'Air quality data is temporarily unavailable.',
        detail: message,
      },
      { status: 502 }
    );
  }
}
