/** Normalize address for GraphQL subgraph queries (must be lowercase) */
export function toSubgraphAddress(address: string | undefined): string {
  if (!address) return '';
  return address.toLowerCase();
}
