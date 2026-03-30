'use client';

import { type ReactNode } from 'react';

/**
 * Check if GraphQL is enabled via environment variable
 * Can be used to quickly disable GraphQL and fallback to on-chain queries
 *
 * Set NEXT_PUBLIC_ENABLE_GRAPHQL=false to disable
 */
export const isGraphQLEnabled = () => {
  const enabled = process.env.NEXT_PUBLIC_ENABLE_GRAPHQL;
  return enabled !== 'false' && enabled !== '0';
};

/**
 * GraphQL Provider for DOTPixel application
 *
 * Note: With graphql-request, we don't need a provider component
 * This component is kept for backward compatibility and feature flag support
 *
 * Features:
 * - Feature flag support: Set NEXT_PUBLIC_ENABLE_GRAPHQL=false to disable
 * - GraphQL queries use graphql-request client directly (no context needed)
 *
 * Usage:
 * Wrap your application or layout with this provider (currently pass-through)
 */
export function GraphQLProvider({ children }: { children: ReactNode }) {
  // Feature flag check: Log warning if disabled
  if (!isGraphQLEnabled()) {
    console.warn('[GraphQL] GraphQL is disabled via NEXT_PUBLIC_ENABLE_GRAPHQL');
  }

  return <>{children}</>;
}
