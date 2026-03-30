/**
 * GraphQL Connection Test Utility
 *
 * Use this to test if the GraphQL endpoint is accessible
 * and returns valid responses
 */

const GRAPHQL_ENDPOINT =
  process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT ||
  'https://dot-pixel-bk.liebi.com/subgraphs/name/dot-pixel';

export async function testGraphQLConnection() {
  console.log('[GraphQL Test] Testing connection to:', GRAPHQL_ENDPOINT);

  try {
    // Simple introspection query to test connection
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          query TestConnection {
            _meta {
              block {
                number
              }
            }
          }
        `,
      }),
    });

    const result = await response.json();

    if (result.errors) {
      console.error('[GraphQL Test] Query returned errors:', result.errors);
      return false;
    }

    console.log('[GraphQL Test] Connection successful:', result.data);
    return true;
  } catch (error) {
    console.error('[GraphQL Test] Connection failed:', error);
    return false;
  }
}

/**
 * Test a simple pixels query
 */
export async function testPixelsQuery() {
  console.log('[GraphQL Test] Testing pixels query...');

  try {
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          query TestPixels {
            pixels(first: 1, where: { round: "1" }) {
              x
              y
              colorR
              colorG
              colorB
            }
          }
        `,
      }),
    });

    const result = await response.json();

    if (result.errors) {
      console.error('[GraphQL Test] Pixels query returned errors:', result.errors);
      return false;
    }

    console.log('[GraphQL Test] Pixels query successful:', result.data);
    return true;
  } catch (error) {
    console.error('[GraphQL Test] Pixels query failed:', error);
    return false;
  }
}
