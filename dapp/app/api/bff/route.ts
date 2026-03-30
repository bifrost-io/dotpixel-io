import { NextRequest, NextResponse } from 'next/server';

const BFF_BASE_URL =
  process.env.NEXT_PUBLIC_BFF_API_URL || 'https://dot-pixel-bff2.liebi.com';

/**
 * Proxy BFF API requests to avoid CORS issues.
 * Usage: /api/bff?path=/v1/full/all-pixels&round=0
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const path = searchParams.get('path');

  if (!path || !path.startsWith('/')) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  const url = new URL(path, BFF_BASE_URL);

  // Forward all query params except 'path'
  searchParams.forEach((value, key) => {
    if (key !== 'path') {
      url.searchParams.set(key, value);
    }
  });

  try {
    const res = await fetch(url.toString(), {
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `BFF error: ${res.status}` },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: 'BFF unavailable' },
      { status: 502 },
    );
  }
}
