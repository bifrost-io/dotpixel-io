import { GraphQLClient } from 'graphql-request';
import { useEffect, useState, useCallback } from 'react';

/**
 * GraphQL API endpoint for DOTPixel backend
 * Connects to The Graph Node indexing Polkadot Asset Hub EVM Testnet
 *
 * Production: https://dot-pixel-bk.liebi.com/subgraphs/name/dot-pixel
 * Local Dev: http://localhost:8000/subgraphs/name/dot-pixel
 */
const GRAPHQL_ENDPOINT =
  process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT ||
  'https://dot-pixel-bk.liebi.com/subgraphs/name/dot-pixel';

/**
 * GraphQL client configuration using graphql-request
 *
 * More reliable than urql for this use case:
 * - Direct fetch API usage
 * - Better compatibility with GraphQL servers
 * - Simpler configuration
 */
export const graphqlClient = new GraphQLClient(GRAPHQL_ENDPOINT, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

/**
 * Query result type compatible with urql
 */
export interface UseQueryResult<T> {
  data: T | undefined;
  fetching: boolean;
  error: Error | undefined;
  stale?: boolean; // For urql compatibility
}

/**
 * useQuery hook compatible with urql API
 *
 * Usage:
 * ```ts
 * const [result] = useQuery<QueryType, VariablesType>({
 *   query: `query { users { id } }`,
 *   variables: {},
 *   pause: false,
 * });
 * ```
 */
export function useQuery<TData = any, TVariables = Record<string, any>>(options: {
  query: string;
  variables?: TVariables;
  pause?: boolean;
}): [UseQueryResult<TData>, () => void] {
  const [data, setData] = useState<TData | undefined>(undefined);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<Error | undefined>(undefined);

  // Serialize variables to prevent infinite loops from object reference changes
  const variablesJson = JSON.stringify(options.variables || {});
  const { query, pause } = options;

  const executeQuery = useCallback(async () => {
    if (pause) {
      return;
    }

    setFetching(true);
    setError(undefined);

    try {
      const variables = JSON.parse(variablesJson);
      const result = await graphqlClient.request<TData>(query, variables);
      setData(result);
    } catch (err) {
      console.error('[GraphQL Query] Error:', err);
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setFetching(false);
    }
  }, [query, variablesJson, pause]);

  // Execute query on mount and when dependencies change
  useEffect(() => {
    executeQuery();
  }, [executeQuery]);

  return [{ data, fetching, error, stale: false }, executeQuery];
}

/**
 * useMutation hook compatible with urql API
 *
 * Usage:
 * ```ts
 * const [result, executeMutation] = useMutation(mutation);
 * await executeMutation({ variables });
 * ```
 */
export function useMutation<T = any>(
  mutation: string
): [UseQueryResult<T>, (variables?: Record<string, any>) => Promise<T>] {
  const [data, setData] = useState<T | undefined>(undefined);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<Error | undefined>(undefined);

  const executeMutation = useCallback(
    async (variables?: Record<string, any>) => {
      setFetching(true);
      setError(undefined);

      try {
        const result = await graphqlClient.request<T>(mutation, variables);
        setData(result);
        return result;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        throw error;
      } finally {
        setFetching(false);
      }
    },
    [mutation]
  );

  return [{ data, fetching, error }, executeMutation];
}
