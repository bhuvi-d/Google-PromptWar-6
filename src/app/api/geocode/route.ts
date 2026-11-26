import { NextRequest, NextResponse } from 'next/server';
import { searchCitiesOpenMeteo } from '@/lib/air-quality/open-meteo';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') ?? '').trim();

  if (query.length < 2) {
    return NextResponse.json({ results: [] }, { status: 200 });
  }

  if (query.length > 100) {
    return NextResponse.json({ error: 'Search query is too long.' }, { status: 400 });
  }

  try {
    const results = await searchCitiesOpenMeteo(query);
    return NextResponse.json({ results }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'City search is temporarily unavailable. Please try again.' },
      { status: 502 }
    );
  }
}
