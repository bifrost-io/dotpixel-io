/**
 * GraphQL cache invalidation utilities
 *
 * Provides mechanisms to invalidate and refetch GraphQL queries
 * when on-chain events occur
 */

type InvalidationCallback = () => void;

const invalidationCallbacks: Map<string, Set<InvalidationCallback>> = new Map();

/**
 * Register a callback to be invoked when a specific query type needs to be invalidated
 *
 * @param queryType - Type of query (e.g., 'user', 'pixels')
 * @param callback - Function to call when invalidation is triggered
 * @returns Cleanup function to unregister the callback
 */
export function onInvalidate(
  queryType: string,
  callback: InvalidationCallback
): () => void {
  if (!invalidationCallbacks.has(queryType)) {
    invalidationCallbacks.set(queryType, new Set());
  }

  const callbacks = invalidationCallbacks.get(queryType)!;
  callbacks.add(callback);

  // Return cleanup function
  return () => {
    callbacks.delete(callback);
    if (callbacks.size === 0) {
      invalidationCallbacks.delete(queryType);
    }
  };
}

/**
 * Invalidate all queries of a specific type
 *
 * @param queryType - Type of query to invalidate
 */
export function invalidateQueries(queryType: string): void {
  const callbacks = invalidationCallbacks.get(queryType);
  if (callbacks) {
    callbacks.forEach((callback) => callback());
  }
}

/**
 * Invalidate multiple query types at once
 *
 * @param queryTypes - Array of query types to invalidate
 */
export function invalidateMultiple(queryTypes: string[]): void {
  queryTypes.forEach((type) => invalidateQueries(type));
}
