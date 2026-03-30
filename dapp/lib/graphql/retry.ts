/**
 * Retry utility for GraphQL operations
 *
 * Implements exponential backoff retry strategy with configurable attempts
 */

/**
 * Retry configuration options
 */
interface RetryOptions {
  /** Maximum number of retry attempts (default: 3) */
  maxAttempts?: number;
  /** Initial delay in milliseconds (default: 1000) */
  initialDelay?: number;
  /** Backoff multiplier (default: 2 for exponential backoff) */
  backoffMultiplier?: number;
  /** Maximum delay in milliseconds (default: 10000) */
  maxDelay?: number;
}

/**
 * Sleep utility for delays
 */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Retry a function with exponential backoff
 *
 * @param fn - Async function to retry
 * @param options - Retry configuration options
 * @returns Result of the function or throws last error
 *
 * @example
 * ```typescript
 * const data = await retryWithBackoff(
 *   async () => {
 *     const result = await client.query(query).toPromise();
 *     if (result.error) throw result.error;
 *     return result.data;
 *   },
 *   { maxAttempts: 3, initialDelay: 1000 }
 * );
 * ```
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    initialDelay = 1000,
    backoffMultiplier = 2,
    maxDelay = 10000,
  } = options;

  let lastError: Error | null = null;
  let delay = initialDelay;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt < maxAttempts) {
        console.warn(
          `[Retry] Attempt ${attempt}/${maxAttempts} failed. Retrying in ${delay}ms...`,
          error
        );
        await sleep(delay);
        delay = Math.min(delay * backoffMultiplier, maxDelay);
      } else {
        console.error(
          `[Retry] All ${maxAttempts} attempts failed. Giving up.`,
          error
        );
      }
    }
  }

  throw lastError;
}

/**
 * Check if an error should trigger a retry
 *
 * Network errors and timeouts should be retried,
 * but GraphQL validation errors should not
 */
export function shouldRetry(error: any): boolean {
  // Network errors should be retried
  if (error.networkError) {
    return true;
  }

  // GraphQL errors with specific codes that are retryable
  if (error.graphQLErrors) {
    return error.graphQLErrors.some((err: any) => {
      // Retry on timeout, rate limit, or temporary server errors
      const retryableCodes = ['TIMEOUT', 'RATE_LIMITED', 'INTERNAL_SERVER_ERROR'];
      return retryableCodes.includes(err.extensions?.code);
    });
  }

  return false;
}
