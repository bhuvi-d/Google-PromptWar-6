import {
  AirQualityData,
  CurrentAirQuality,
  HourlyAirQualityPoint,
  UserLocation,
} from '../../types/airwise';

export const DEFAULT_LOCATION: UserLocation = {
  id: 'default-delhi',
  name: 'Delhi',
  country: 'India',
  admin1: 'Delhi',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 'Asia/Kolkata',
  source: 'default',
};

export interface AirQualityProvider {
  name: string;
  fetchAirQuality(location: UserLocation): Promise<AirQualityData>;
}

interface OpenMeteoAirQualityRaw {
  latitude?: number;
  longitude?: number;
  elevation?: number;
  timezone?: string;
  timezone_abbreviation?: string;
  current?: {
    time?: string;
    pm2_5?: number | null;
    pm10?: number | null;
    ozone?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    carbon_monoxide?: number | null;
    us_aqi?: number | null;
    european_aqi?: number | null;
  };
  hourly?: {
    time?: string[];
    pm2_5?: (number | null)[];
    pm10?: (number | null)[];
    ozone?: (number | null)[];
    nitrogen_dioxide?: (number | null)[];
    sulphur_dioxide?: (number | null)[];
    carbon_monoxide?: (number | null)[];
    us_aqi?: (number | null)[];
    european_aqi?: (number | null)[];
  };
  error?: boolean;
  reason?: string;
}

interface OpenMeteoGeocodingRaw {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
    timezone?: string;
  }>;
  error?: boolean;
  reason?: string;
}

function toNumberOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.round(val * 10) / 10;
  }
  return null;
}

function formatHourLabel(isoTime: string): string {
  // Expected format: "2026-11-26T14:00"
  const tIndex = isoTime.indexOf('T');
  if (tIndex !== -1 && isoTime.length >= tIndex + 6) {
    return isoTime.slice(tIndex + 1, tIndex + 6);
  }
  return isoTime;
}

export function normalizeOpenMeteoResponse(
  raw: OpenMeteoAirQualityRaw,
  location: UserLocation
): AirQualityData {
  if (raw.error) {
    throw new Error(raw.reason || 'Open-Meteo returned an error response.');
  }

  const times = raw.hourly?.time ?? [];
  const hourly: HourlyAirQualityPoint[] = times.map((time, idx) => ({
    time,
    hourLabel: formatHourLabel(time),
    pm2_5: toNumberOrNull(raw.hourly?.pm2_5?.[idx]),
    pm10: toNumberOrNull(raw.hourly?.pm10?.[idx]),
    ozone: toNumberOrNull(raw.hourly?.ozone?.[idx]),
    nitrogen_dioxide: toNumberOrNull(raw.hourly?.nitrogen_dioxide?.[idx]),
    sulphur_dioxide: toNumberOrNull(raw.hourly?.sulphur_dioxide?.[idx]),
    carbon_monoxide: toNumberOrNull(raw.hourly?.carbon_monoxide?.[idx]),
    us_aqi: toNumberOrNull(raw.hourly?.us_aqi?.[idx]),
    european_aqi: toNumberOrNull(raw.hourly?.european_aqi?.[idx]),
  }));

  const current: CurrentAirQuality = {
    time: raw.current?.time ?? times[0] ?? new Date().toISOString(),
    pm2_5: toNumberOrNull(raw.current?.pm2_5),
    pm10: toNumberOrNull(raw.current?.pm10),
    ozone: toNumberOrNull(raw.current?.ozone),
    nitrogen_dioxide: toNumberOrNull(raw.current?.nitrogen_dioxide),
    sulphur_dioxide: toNumberOrNull(raw.current?.sulphur_dioxide),
    carbon_monoxide: toNumberOrNull(raw.current?.carbon_monoxide),
    us_aqi: toNumberOrNull(raw.current?.us_aqi),
    european_aqi: toNumberOrNull(raw.current?.european_aqi),
  };

  return {
    location: {
      ...location,
      timezone: raw.timezone ?? location.timezone ?? 'UTC',
    },
    timezone: raw.timezone ?? location.timezone ?? 'UTC',
    timezoneAbbreviation: raw.timezone_abbreviation ?? '',
    elevation: typeof raw.elevation === 'number' ? raw.elevation : null,
    current,
    hourly,
    metadata: {
      provider: 'Open-Meteo Air Quality API (CAMS Atmospheric Model)',
      modelNote:
        'Values are atmospheric model forecasts (~11–40 km grid resolution), not local street-level sensor readings.',
      isForecastBased: true,
      fetchedAt: new Date().toISOString(),
    },
  };
}

export class OpenMeteoAirQualityProvider implements AirQualityProvider {
  name = 'Open-Meteo Air Quality API';

  async fetchAirQuality(location: UserLocation): Promise<AirQualityData> {
    const params = new URLSearchParams({
      latitude: location.latitude.toString(),
      longitude: location.longitude.toString(),
      current:
        'pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,us_aqi,european_aqi',
      hourly:
        'pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,us_aqi,european_aqi',
      timezone: 'auto',
      forecast_days: '2',
    });

    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
    const response = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Air quality service returned HTTP ${response.status}`);
    }

    const raw = (await response.json()) as OpenMeteoAirQualityRaw;
    return normalizeOpenMeteoResponse(raw, location);
  }
}

export const defaultAirQualityProvider = new OpenMeteoAirQualityProvider();

export async function searchCitiesOpenMeteo(query: string): Promise<UserLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const params = new URLSearchParams({
    name: trimmed,
    count: '8',
    language: 'en',
    format: 'json',
  });

  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`Geocoding service returned HTTP ${response.status}`);
  }

  const raw = (await response.json()) as OpenMeteoGeocodingRaw;
  if (raw.error) {
    throw new Error(raw.reason || 'Geocoding API error');
  }

  return (raw.results ?? []).map((item) => ({
    id: String(item.id),
    name: item.name,
    country: item.country ?? 'Unknown',
    admin1: item.admin1,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone,
    source: 'search' as const,
  }));
}
