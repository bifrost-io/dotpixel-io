'use client';

import { useState } from 'react';

export default function TestGraphQLPage() {
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const testGraphQL = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    const endpoint = 'https://dot-pixel-bk.liebi.com/subgraphs/name/dot-pixel';

    const query = {
      query: `
        query Users($first: Int) {
          users(first: $first) {
            id
            points
            pixelCount
          }
        }
      `,
      variables: {
        first: 3,
      },
    };

    console.log('🚀 Testing GraphQL...');
    console.log('Endpoint:', endpoint);
    console.log('Request:', query);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(query),
      });

      console.log('Response Status:', response.status);
      console.log('Response Headers:', {
        'content-type': response.headers.get('content-type'),
        'access-control-allow-origin': response.headers.get('access-control-allow-origin'),
      });

      const contentType = response.headers.get('content-type');

      if (contentType?.includes('application/json')) {
        const data = await response.json();
        console.log('✅ Success!', data);
        setResult(data);
      } else {
        const text = await response.text();
        console.error('❌ Got HTML instead of JSON');
        console.error('First 500 chars:', text.substring(0, 500));
        setError('Received HTML instead of JSON. Check console for details.');
      }
    } catch (err: any) {
      console.error('❌ Fetch failed:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white border-4 border-black shadow-lg p-6">
          <h1 className="text-3xl font-bold mb-6">GraphQL Test Page</h1>

          <div className="mb-6">
            <p className="mb-2">
              <strong>Endpoint:</strong>{' '}
              <code className="bg-gray-100 px-2 py-1 text-sm">
                https://dot-pixel-bk.liebi.com/subgraphs/name/dot-pixel
              </code>
            </p>
            <p className="mb-4">
              <strong>Query:</strong> Fetch first 3 users
            </p>
          </div>

          <button
            onClick={testGraphQL}
            disabled={loading}
            className="bg-primary hover:bg-primary-hover text-white px-6 py-3 border-4 border-black font-bold uppercase disabled:opacity-50"
          >
            {loading ? 'Testing...' : 'Test GraphQL Request'}
          </button>

          {error && (
            <div className="mt-6 p-4 bg-red-100 border-2 border-red-500">
              <h3 className="font-bold text-red-700 mb-2">❌ Error</h3>
              <p className="text-red-600">{error}</p>
            </div>
          )}

          {result && (
            <div className="mt-6 p-4 bg-green-100 border-2 border-green-500">
              <h3 className="font-bold text-green-700 mb-2">✅ Success</h3>
              <pre className="bg-white p-4 overflow-auto text-sm border border-green-300">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}

          <div className="mt-8 p-4 bg-blue-50 border-2 border-blue-300">
            <h3 className="font-bold mb-2">🔍 Debug Instructions</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm">
              <li>Click "Test GraphQL Request" button</li>
              <li>Open browser console (F12)</li>
              <li>Check the console logs for detailed request/response info</li>
              <li>
                If you see ✅ Success, GraphQL is working!
              </li>
              <li>
                If you see ❌ Error, check console for HTML response
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
