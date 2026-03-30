/**
 * GraphQL Debug Utility
 *
 * Test GraphQL endpoint with raw fetch to debug issues
 */

const GRAPHQL_ENDPOINT = 'https://dot-pixel-bk.liebi.com/subgraphs/name/dot-pixel';

/**
 * Test GraphQL endpoint with raw fetch
 */
export async function testGraphQLEndpoint() {
  console.log('[GraphQL Debug] Testing endpoint:', GRAPHQL_ENDPOINT);

  const query = `
    query TestQuery {
      users(first: 1) {
        id
        points
      }
    }
  `;

  try {
    console.log('[GraphQL Debug] Sending request...');

    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ query }),
    });

    console.log('[GraphQL Debug] Response status:', response.status);
    console.log('[GraphQL Debug] Response headers:', {
      'content-type': response.headers.get('content-type'),
      'access-control-allow-origin': response.headers.get('access-control-allow-origin'),
    });

    const contentType = response.headers.get('content-type');

    if (contentType?.includes('application/json')) {
      const data = await response.json();
      console.log('[GraphQL Debug] ✅ Success! Response:', data);
      return data;
    } else {
      const text = await response.text();
      console.error('[GraphQL Debug] ❌ Got HTML instead of JSON');
      console.error('[GraphQL Debug] First 500 chars:', text.substring(0, 500));
      return null;
    }
  } catch (error) {
    console.error('[GraphQL Debug] ❌ Fetch failed:', error);
    return null;
  }
}

/**
 * Run debug test on page load
 */
if (typeof window !== 'undefined') {
  // Run test when this module is imported
  testGraphQLEndpoint();
}
