const http = require('http');
const https = require('https');
const TARGET = 'eth-rpc-testnet.polkadot.io';
const PORT = 8545;

// ─── Block hash <-> number cache for Substrate finality workaround ───
// Polkadot Asset Hub blocks can change hash between production and finalization.
// graph-node sees a hash via eth_getBlockByNumber("latest"), then later fetches
// it via eth_getBlockByHash — but by then the hash may have changed.
// This cache lets us fall back to eth_getBlockByNumber when a hash lookup returns null.
const hashToNumber = new Map();   // hash -> hex blockNumber
const numberToLatest = new Map(); // hex blockNumber -> latest known hash
const CACHE_MAX = 2000;

function cacheBlock(result) {
  if (!result || !result.hash || !result.number) return;
  const h = result.hash.toLowerCase();
  const n = result.number.toLowerCase();
  hashToNumber.set(h, n);
  numberToLatest.set(n, h);
  // Evict old entries
  if (hashToNumber.size > CACHE_MAX) {
    const it = hashToNumber.keys();
    for (let i = 0; i < 500; i++) it.next();
    // delete oldest 500
    const keysToDelete = [];
    const iter = hashToNumber.keys();
    for (let i = 0; i < 500; i++) keysToDelete.push(iter.next().value);
    keysToDelete.forEach(k => hashToNumber.delete(k));
  }
}

// ─── Promisified upstream request ───
function upstreamRequest(bodyStr) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: TARGET,
      port: 443,
      path: '/',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(bodyStr) },
    };
    const req = https.request(options, proxyRes => {
      let respBody = '';
      proxyRes.on('data', chunk => respBody += chunk);
      proxyRes.on('end', () => resolve({ status: proxyRes.statusCode, body: respBody }));
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

// ─── Handle a single JSON-RPC request object ───
async function handleSingleRequest(parsed, rawBody) {
  const method = parsed.method;
  const params = parsed.params || [];

  // --- Intercept eth_getBlockByNumber("0x0") -> "earliest" ---
  if (method === 'eth_getBlockByNumber' && params[0] === '0x0') {
    console.log('[proxy] intercepting genesis block request -> forwarding as "earliest"');
    const modReq = { ...parsed, params: ['earliest', ...params.slice(1)] };
    const { body } = await upstreamRequest(JSON.stringify(modReq));
    try {
      const resp = JSON.parse(body);
      if (resp.result) {
        resp.result.number = '0x0';
        cacheBlock(resp.result);
      }
      return JSON.stringify(resp);
    } catch (e) {
      return body;
    }
  }

  // --- Intercept eth_getBlockByNumber("latest") -> "finalized" ---
  // Polkadot Substrate blocks change hash between production and finalization.
  // By always returning finalized blocks, graph-node sees stable hashes.
  if (method === 'eth_getBlockByNumber' && params[0] === 'latest') {
    console.log('[proxy] rewriting "latest" -> "finalized" for Substrate finality');
    const modReq = { ...parsed, params: ['finalized', ...params.slice(1)] };
    const modBody = JSON.stringify(modReq);
    const start = Date.now();
    const { body } = await upstreamRequest(modBody);
    const elapsed = Date.now() - start;
    try {
      const resp = JSON.parse(body);
      if (resp.result) {
        cacheBlock(resp.result);
      }
      console.log(`[proxy] eth_getBlockByNumber(finalized) forwarded in ${elapsed}ms`);
      return JSON.stringify(resp);
    } catch (e) {
      return body;
    }
  }

  // --- Forward normally first ---
  const start = Date.now();
  const { status, body } = await upstreamRequest(rawBody);
  const elapsed = Date.now() - start;

  // --- After forwarding, cache any block results ---
  try {
    const resp = JSON.parse(body);

    // Cache blocks returned by eth_getBlockByNumber
    if (method === 'eth_getBlockByNumber' && resp.result && resp.result.hash) {
      cacheBlock(resp.result);
    }

    // --- Handle eth_getBlockByHash returning null (Substrate finality issue) ---
    if (method === 'eth_getBlockByHash' && resp.result === null) {
      const requestedHash = (params[0] || '').toLowerCase();
      const cachedNumber = hashToNumber.get(requestedHash);
      if (cachedNumber) {
        console.log(`[proxy] eth_getBlockByHash(${requestedHash.slice(0,10)}...) returned null — retrying as eth_getBlockByNumber(${cachedNumber})`);
        const fallbackReq = {
          jsonrpc: '2.0',
          id: parsed.id,
          method: 'eth_getBlockByNumber',
          params: [cachedNumber, params[1] !== undefined ? params[1] : false],
        };
        const fb = await upstreamRequest(JSON.stringify(fallbackReq));
        try {
          const fbResp = JSON.parse(fb.body);
          if (fbResp.result) {
            cacheBlock(fbResp.result);
            console.log(`[proxy] fallback succeeded, got block ${fbResp.result.number} hash ${fbResp.result.hash.slice(0,10)}...`);
          }
          return fb.body;
        } catch (e) {
          return fb.body;
        }
      } else {
        console.log(`[proxy] eth_getBlockByHash(${requestedHash.slice(0,10)}...) returned null, no cached number for fallback`);
      }
    }

    console.log(`[proxy] ${method} forwarded in ${elapsed}ms`);
    return body;
  } catch (e) {
    console.log(`[proxy] ${method} forwarded in ${elapsed}ms (non-JSON response)`);
    return body;
  }
}

// ─── HTTP server ───
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', async () => {
    let parsed;
    try { parsed = JSON.parse(body); } catch (e) { parsed = null; }

    if (!parsed) {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    try {
      // Handle JSON-RPC batch requests
      if (Array.isArray(parsed)) {
        console.log(`[proxy] batch request with ${parsed.length} calls`);
        const results = await Promise.all(
          parsed.map(item => handleSingleRequest(item, JSON.stringify(item)))
        );
        const combined = results.map(r => { try { return JSON.parse(r); } catch(e) { return r; } });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(combined));
      } else {
        console.log(`[proxy] ${parsed.method} ${JSON.stringify(parsed.params || [])}`);
        const result = await handleSingleRequest(parsed, body);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(result);
      }
    } catch (err) {
      console.error(`[proxy] error: ${err.message}`);
      res.writeHead(502);
      res.end('Bad Gateway');
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('RPC proxy on http://0.0.0.0:' + PORT + ' -> https://' + TARGET);
  console.log('Features:');
  console.log('  - eth_getBlockByNumber("0x0") -> "earliest" (genesis block fix)');
  console.log('  - eth_getBlockByNumber("latest") -> "finalized" (Substrate finality fix)');
  console.log('  - eth_getBlockByHash(null result) -> fallback to eth_getBlockByNumber');
  console.log('  - Block hash<->number caching for finality workaround');
});
