const BFF_BASE_URL =
  process.env.NEXT_PUBLIC_BFF_API_URL || 'https://dot-pixel-bff2.liebi.com';

const DEFAULT_TIMEOUT = 20_000;
const MAX_PIXELS = 100_000;

/** BFF returns '0' as lastBoughtAt when no pixels exist yet */
export const BFF_NO_DATA_CURSOR = '0';

export class BffError extends Error {
  constructor(
    public status: number,
    public retryable: boolean,
    message: string,
  ) {
    super(message);
    this.name = 'BffError';
  }
}

export interface BffPixelItem {
  id: string;
  round: string;
  x: string;
  y: string;
  owner: string;
  colorR: number;
  colorG: number;
  colorB: number;
  price: string;
  buyCount: number;
  lastBoughtAt: string;
  lastTransactionHash: string;
}

export interface BffPixelsResponse {
  count: number;
  lastBoughtAt?: string;
  items: BffPixelItem[];
}

export function transformBffPixel(pixel: BffPixelItem) {
  return {
    ...pixel,
    round: BigInt(pixel.round),
    x: BigInt(pixel.x),
    y: BigInt(pixel.y),
    price: BigInt(pixel.price),
    lastBoughtAt: BigInt(pixel.lastBoughtAt),
  };
}

function mergeSignals(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any(signals);
  }
  const controller = new AbortController();
  for (const sig of signals) {
    if (sig.aborted) {
      controller.abort(sig.reason);
      break;
    }
    sig.addEventListener('abort', () => controller.abort(sig.reason), { once: true });
  }
  return controller.signal;
}

export async function bffGet<T>(
  path: string,
  params?: Record<string, string>,
  options?: { signal?: AbortSignal; timeoutMs?: number },
): Promise<T> {
  const { signal, timeoutMs = DEFAULT_TIMEOUT } = options || {};

  const bffUrl = new URL(path, BFF_BASE_URL);
  if (params) {
    Object.entries(params).forEach(([k, v]) => bffUrl.searchParams.set(k, v));
  }
  const url = bffUrl.toString();

  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), timeoutMs);

  const mergedSignal = signal
    ? mergeSignals([signal, timeoutController.signal])
    : timeoutController.signal;

  try {
    const res = await fetch(url, { signal: mergedSignal, cache: 'no-store' });

    if (res.status >= 400 && res.status < 500) {
      throw new BffError(res.status, false, `BFF client error: ${res.status}`);
    }
    if (!res.ok) {
      throw new BffError(res.status, true, `BFF server error: ${res.status}`);
    }

    return res.json();
  } catch (err) {
    // Distinguish caller abort vs timeout abort
    if ((err as Error).name === 'AbortError') {
      if (signal?.aborted) throw err; // Caller cancelled — rethrow as-is
      throw new BffError(504, true, 'BFF request timed out');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function validatePixelsResponse(data: BffPixelsResponse): BffPixelsResponse {
  if (data.items.length > MAX_PIXELS) {
    console.warn(`[BFF] Response truncated: ${data.items.length} → ${MAX_PIXELS}`);
    return { count: MAX_PIXELS, lastBoughtAt: data.lastBoughtAt, items: data.items.slice(0, MAX_PIXELS) };
  }
  return data;
}
