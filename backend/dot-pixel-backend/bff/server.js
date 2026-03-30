import http from "node:http";
import { URL } from "node:url";
import { createClient } from "redis";
import { gzipSync, gunzipSync } from "node:zlib";
import { randomBytes } from "node:crypto";

const PORT = Number(process.env.PORT || 8090);
const SUBGRAPH_URL =
  process.env.SUBGRAPH_URL ||
  "http://localhost:8000/subgraphs/name/dot-pixel";
const PAGE_SIZE = Number(process.env.PAGE_SIZE || 1000);
const MAX_TOTAL_ROWS = Number(process.env.MAX_TOTAL_ROWS || 200000);
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 15000);
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

// Cache settings for `/v1/full/all-pixels?round=<round>`
const ALL_PIXELS_CACHE_TTL_SECONDS = Number(process.env.ALL_PIXELS_CACHE_TTL_SECONDS || 60);
const ALL_PIXELS_CACHE_LOCK_TTL_MS = Number(process.env.ALL_PIXELS_CACHE_LOCK_TTL_MS || 30000);
const ALL_PIXELS_CACHE_WAIT_MS = Number(process.env.ALL_PIXELS_CACHE_WAIT_MS || 1500);
const ALL_PIXELS_CACHE_GZIP =
  process.env.ALL_PIXELS_CACHE_GZIP === undefined
    ? true
    : process.env.ALL_PIXELS_CACHE_GZIP === "true";

// Safety limits (protect both API response and Redis memory usage).
const ALL_PIXELS_MAX_RESPONSE_BYTES = Number(
  process.env.ALL_PIXELS_MAX_RESPONSE_BYTES || 50_000_000
);
const ALL_PIXELS_CACHE_MAX_BYTES = Number(
  process.env.ALL_PIXELS_CACHE_MAX_BYTES || 30_000_000
);

function json(res, statusCode, payload) {
  res.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function jsonString(res, statusCode, jsonStringValue) {
  res.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  res.end(jsonStringValue);
}

async function fetchGraphQL(query, variables) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(SUBGRAPH_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Subgraph HTTP ${response.status}`);
    }

    const result = await response.json();
    if (result.errors?.length) {
      throw new Error(result.errors[0].message || "Subgraph GraphQL error");
    }

    return result.data;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchAllPages({
  query,
  variables,
  fieldName,
  pageSize = PAGE_SIZE,
  maxTotalRows = MAX_TOTAL_ROWS,
}) {
  const merged = [];
  let skip = 0;

  for (;;) {
    const pageVariables = {
      ...variables,
      first: pageSize,
      skip,
    };

    const data = await fetchGraphQL(query, pageVariables);
    const rows = data[fieldName];

    if (!Array.isArray(rows)) {
      throw new Error(`Expected array field "${fieldName}" from subgraph`);
    }

    merged.push(...rows);

    if (merged.length > maxTotalRows) {
      throw new Error(
        `Exceeded MAX_TOTAL_ROWS=${maxTotalRows}, aborting to protect service`
      );
    }

    if (rows.length < pageSize) {
      return merged;
    }

    skip += pageSize;
  }
}

function parseBigIntOrNull(value) {
  try {
    if (value === null || value === undefined) return null;
    // GraphQL BigInt values come through as strings in JSON.
    return BigInt(value);
  } catch {
    return null;
  }
}

function dedupPixelsByIdKeepNewest(items) {
  // When subgraph data changes while paginating, the same Pixel may appear
  // multiple times in a single request. Dedup by Pixel.id and keep the
  // variant with the newest lastBoughtAt.
  const byId = new Map();
  const noId = [];

  for (const item of items) {
    const id = item?.id;
    if (!id) {
      noId.push(item);
      continue;
    }

    const existing = byId.get(id);
    if (!existing) {
      byId.set(id, item);
      continue;
    }

    const existingTs = parseBigIntOrNull(existing?.lastBoughtAt);
    const itemTs = parseBigIntOrNull(item?.lastBoughtAt);

    if (existingTs !== null && itemTs !== null) {
      // Keep the newest snapshot.
      if (itemTs >= existingTs) byId.set(id, item);
    } else {
      // If timestamps are missing/unparseable, just keep the latest occurrence.
      byId.set(id, item);
    }
  }

  const deduped = [...byId.values(), ...noId];
  deduped.sort((a, b) => {
    const aTs = parseBigIntOrNull(a?.lastBoughtAt);
    const bTs = parseBigIntOrNull(b?.lastBoughtAt);
    if (aTs === null || bTs === null) {
      return String(b?.lastBoughtAt ?? "").localeCompare(String(a?.lastBoughtAt ?? ""));
    }
    if (aTs === bTs) return 0;
    return aTs > bTs ? -1 : 1; // desc
  });

  return deduped;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let redisClientPromise;
async function getRedisClientOrNull() {
  if (redisClientPromise === undefined) {
    redisClientPromise = (async () => {
      const client = createClient({ url: REDIS_URL });
      client.on("error", (err) => {
        // Avoid crashing the server due to Redis connectivity issues.
        console.error("[redis] error:", err);
      });
      await client.connect();
      return client;
    })();
  }

  try {
    return await redisClientPromise;
  } catch (err) {
    console.error("[redis] connect failed, disabling cache:", err);
    redisClientPromise = undefined;
    return null;
  }
}

const allPixelsInFlight = new Map();

async function getAllPixelsRoundJsonCached({ round, query, variables, fieldName }) {
  const cacheKey = `full:all-pixels:round:${round}`;
  const lockKey = `full:all-pixels:round:${round}:lock`;

  const redis = await getRedisClientOrNull();

  async function fetchFreshJsonString() {
    const rows = await fetchAllPages({ query, variables, fieldName });
    const payload = { count: rows.length, items: rows };
    const jsonStringValue = JSON.stringify(payload);
    const jsonBytes = Buffer.byteLength(jsonStringValue, "utf8");
    if (jsonBytes > ALL_PIXELS_MAX_RESPONSE_BYTES) {
      throw new Error(
        `Response too large (${jsonBytes} bytes), limit is ${ALL_PIXELS_MAX_RESPONSE_BYTES}`
      );
    }
    return { jsonStringValue };
  }

  function decodeCachedValue(cached) {
    if (!cached) return null;
    if (!ALL_PIXELS_CACHE_GZIP) return cached;
    const compressed = Buffer.from(cached, "base64");
    return gunzipSync(compressed).toString("utf8");
  }

  // 1) Cache hit path
  if (redis) {
    const cached = await redis.get(cacheKey);
    const decoded = decodeCachedValue(cached);
    if (decoded) return decoded;
  }

  // If Redis is down, fall back to direct fetch.
  if (!redis) {
    const { jsonStringValue } = await fetchFreshJsonString();
    return jsonStringValue;
  }

  // 2) Cache miss: distributed lock to prevent cache stampede.
  const lockToken = randomBytes(16).toString("hex");
  let lockAcquired = false;
  try {
    const lockRes = await redis.set(lockKey, lockToken, {
      NX: true,
      PX: ALL_PIXELS_CACHE_LOCK_TTL_MS,
    });
    lockAcquired = lockRes === "OK";

    if (!lockAcquired) {
      const deadline = Date.now() + ALL_PIXELS_CACHE_WAIT_MS;
      while (Date.now() < deadline) {
        const cached = await redis.get(cacheKey);
        const decoded = decodeCachedValue(cached);
        if (decoded) return decoded;
        await sleep(100);
      }

      // Last attempt: try again to become the fetcher.
      const lockRes2 = await redis.set(lockKey, lockToken, {
        NX: true,
        PX: ALL_PIXELS_CACHE_LOCK_TTL_MS,
      });
      lockAcquired = lockRes2 === "OK";
    }

    const { jsonStringValue } = await fetchFreshJsonString();

    // 3) Write cache (even if lock was not acquired, to reduce future misses).
    try {
      let cacheValue;
      if (ALL_PIXELS_CACHE_GZIP) {
        const compressed = gzipSync(Buffer.from(jsonStringValue, "utf8"));
        if (compressed.length <= ALL_PIXELS_CACHE_MAX_BYTES) {
          cacheValue = compressed.toString("base64");
          await redis.set(cacheKey, cacheValue, { EX: ALL_PIXELS_CACHE_TTL_SECONDS });
        }
      } else {
        const jsonBytes = Buffer.byteLength(jsonStringValue, "utf8");
        if (jsonBytes <= ALL_PIXELS_CACHE_MAX_BYTES) {
          cacheValue = jsonStringValue;
          await redis.set(cacheKey, cacheValue, { EX: ALL_PIXELS_CACHE_TTL_SECONDS });
        }
      }
    } catch (err) {
      console.error("[redis] set cache failed:", err);
    }

    return jsonStringValue;
  } finally {
    // Release lock only if we still own it.
    if (lockAcquired) {
      try {
        const current = await redis.get(lockKey);
        if (current === lockToken) {
          await redis.del(lockKey);
        }
      } catch (err) {
        console.error("[redis] release lock failed:", err);
      }
    }
  }
}

const PIXEL_FIELDS =
  "id round x y owner colorR colorG colorB price buyCount lastBoughtAt lastTransactionHash";
const USER_FIELDS =
  "id pixelCount totalBought totalSpent totalClaimed fomoRewardTotal fomoRewardClaimed fomoRewardUnclaimed fomoPrincipalTotal points registered inviter lastActive";
const BOUGHT_PIXEL_FIELDS =
  "id user round x y colorR colorG colorB price blockNumber blockTimestamp transactionHash";
const CONTRIBUTOR_REWARD_CLAIMED_FIELDS =
  "id user totalReward blockNumber blockTimestamp transactionHash";
const FOMO_REWARD_CLAIMED_FIELDS =
  "id user totalReward blockNumber blockTimestamp transactionHash";
const INITIALIZED_FIELDS =
  "id version blockNumber blockTimestamp transactionHash";
const OWNERSHIP_TRANSFERRED_FIELDS =
  "id previousOwner newOwner blockNumber blockTimestamp transactionHash";
const PERIOD_FINALIZED_FIELDS =
  "id periodIndex totalPointsAtEnd rewardPoolForThisPeriod blockNumber blockTimestamp transactionHash";
const PIXEL_PREMIUM_DISTRIBUTED_FIELDS =
  "id lastOwner round x y lastPrice premiumToSeller blockNumber blockTimestamp transactionHash";
const REGISTERED_FIELDS = "id user inviter blockNumber blockTimestamp transactionHash";
const BATCH_PIXELS_BOUGHT_LOG_FIELDS =
  "id user inviter totalValue totalInviterReward blockNumber blockTimestamp transactionHash";
const CLAIMED_LOG_FIELDS = "id to amount blockNumber blockTimestamp transactionHash";
const INVITE_USER_STAT_FIELDS = "id totalInviterReward updatedAt";
const INVITER_INVITEE_STAT_FIELDS =
  "id inviter invitee joinedAt totalInviterReward updatedAt";

function optParam(params, key) {
  const value = params.get(key);
  return value === null ? undefined : value;
}

function optLowerHex(params, key) {
  const value = optParam(params, key);
  if (!value) return undefined;
  return value.toLowerCase();
}

function buildCollectionQuery(rootField, params) {
  const firstVars = "$first: Int!, $skip: Int!";

  switch (rootField) {
    case "pixels": {
      const owner = optLowerHex(params, "owner");
      const round = optParam(params, "round");
      if (owner && round) {
        return {
          query: `query PixelsByOwnerRound($owner: Bytes!, $round: BigInt!, $first: Int!, $skip: Int!) {
            pixels(where: { owner: $owner, round: $round }, first: $first, skip: $skip, orderBy: lastBoughtAt, orderDirection: desc) {
              ${PIXEL_FIELDS}
            }
          }`,
          variables: { owner, round },
          fieldName: "pixels",
        };
      }
      if (owner) {
        return {
          query: `query PixelsByOwner($owner: Bytes!, $first: Int!, $skip: Int!) {
            pixels(where: { owner: $owner }, first: $first, skip: $skip, orderBy: lastBoughtAt, orderDirection: desc) {
              ${PIXEL_FIELDS}
            }
          }`,
          variables: { owner },
          fieldName: "pixels",
        };
      }
      if (round) {
        return {
          query: `query PixelsByRound($round: BigInt!, $first: Int!, $skip: Int!) {
            pixels(where: { round: $round }, first: $first, skip: $skip, orderBy: lastBoughtAt, orderDirection: desc) {
              ${PIXEL_FIELDS}
            }
          }`,
          variables: { round },
          fieldName: "pixels",
        };
      }
      return {
        query: `query PixelsAll($first: Int!, $skip: Int!) {
          pixels(first: $first, skip: $skip, orderBy: lastBoughtAt, orderDirection: desc) {
            ${PIXEL_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "pixels",
      };
    }
    case "users":
      return {
        query: `query UsersAll($first: Int!, $skip: Int!) {
          users(first: $first, skip: $skip, orderBy: points, orderDirection: desc) {
            ${USER_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "users",
      };
    case "boughtPixels": {
      const user = optLowerHex(params, "user");
      if (user) {
        return {
          query: `query BoughtPixelsByUser($user: Bytes!, $first: Int!, $skip: Int!) {
            boughtPixels(where: { user: $user }, first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
              ${BOUGHT_PIXEL_FIELDS}
            }
          }`,
          variables: { user },
          fieldName: "boughtPixels",
        };
      }
      return {
        query: `query BoughtPixelsAll($first: Int!, $skip: Int!) {
          boughtPixels(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${BOUGHT_PIXEL_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "boughtPixels",
      };
    }
    case "contributorRewardClaimeds": {
      const user = optLowerHex(params, "user");
      if (user) {
        return {
          query: `query ContributorRewardClaimedsByUser($user: Bytes!, $first: Int!, $skip: Int!) {
            contributorRewardClaimeds(where: { user: $user }, first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
              ${CONTRIBUTOR_REWARD_CLAIMED_FIELDS}
            }
          }`,
          variables: { user },
          fieldName: "contributorRewardClaimeds",
        };
      }
      return {
        query: `query ContributorRewardClaimedsAll($first: Int!, $skip: Int!) {
          contributorRewardClaimeds(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${CONTRIBUTOR_REWARD_CLAIMED_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "contributorRewardClaimeds",
      };
    }
    case "fomoRewardClaimeds": {
      const user = optLowerHex(params, "user");
      if (user) {
        return {
          query: `query FomoRewardClaimedsByUser($user: Bytes!, $first: Int!, $skip: Int!) {
            fomoRewardClaimeds(where: { user: $user }, first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
              ${FOMO_REWARD_CLAIMED_FIELDS}
            }
          }`,
          variables: { user },
          fieldName: "fomoRewardClaimeds",
        };
      }
      return {
        query: `query FomoRewardClaimedsAll($first: Int!, $skip: Int!) {
          fomoRewardClaimeds(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${FOMO_REWARD_CLAIMED_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "fomoRewardClaimeds",
      };
    }
    case "claimedLogs": {
      const to = optLowerHex(params, "to");
      if (to) {
        return {
          query: `query ClaimedLogsByTo($to: Bytes!, $first: Int!, $skip: Int!) {
            claimedLogs(where: { to: $to }, first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
              ${CLAIMED_LOG_FIELDS}
            }
          }`,
          variables: { to },
          fieldName: "claimedLogs",
        };
      }
      return {
        query: `query ClaimedLogsAll($first: Int!, $skip: Int!) {
          claimedLogs(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${CLAIMED_LOG_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "claimedLogs",
      };
    }
    case "batchPixelsBoughtLogs": {
      const user = optLowerHex(params, "user");
      if (user) {
        return {
          query: `query BatchPixelsBoughtLogsByUser($user: Bytes!, $first: Int!, $skip: Int!) {
            batchPixelsBoughtLogs(where: { user: $user }, first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
              ${BATCH_PIXELS_BOUGHT_LOG_FIELDS}
            }
          }`,
          variables: { user },
          fieldName: "batchPixelsBoughtLogs",
        };
      }
      return {
        query: `query BatchPixelsBoughtLogsAll($first: Int!, $skip: Int!) {
          batchPixelsBoughtLogs(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${BATCH_PIXELS_BOUGHT_LOG_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "batchPixelsBoughtLogs",
      };
    }
    case "inviterInviteeStats": {
      const inviter = optLowerHex(params, "inviter");
      if (inviter) {
        return {
          query: `query InviterInviteeStatsByInviter($inviter: Bytes!, $first: Int!, $skip: Int!) {
            inviterInviteeStats(where: { inviter: $inviter }, first: $first, skip: $skip, orderBy: joinedAt, orderDirection: desc) {
              ${INVITER_INVITEE_STAT_FIELDS}
            }
          }`,
          variables: { inviter },
          fieldName: "inviterInviteeStats",
        };
      }
      return {
        query: `query InviterInviteeStatsAll($first: Int!, $skip: Int!) {
          inviterInviteeStats(first: $first, skip: $skip, orderBy: joinedAt, orderDirection: desc) {
            ${INVITER_INVITEE_STAT_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "inviterInviteeStats",
      };
    }
    case "registereds": {
      const inviter = optLowerHex(params, "inviter");
      if (inviter) {
        return {
          query: `query RegisteredsByInviter($inviter: Bytes!, $first: Int!, $skip: Int!) {
            registereds(where: { inviter: $inviter }, first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
              ${REGISTERED_FIELDS}
            }
          }`,
          variables: { inviter },
          fieldName: "registereds",
        };
      }
      return {
        query: `query RegisteredsAll($first: Int!, $skip: Int!) {
          registereds(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${REGISTERED_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "registereds",
      };
    }
    case "periodFinalizeds":
      return {
        query: `query PeriodFinalizedsAll($first: Int!, $skip: Int!) {
          periodFinalizeds(first: $first, skip: $skip, orderBy: periodIndex, orderDirection: desc) {
            ${PERIOD_FINALIZED_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "periodFinalizeds",
      };
    case "pixelPremiumDistributeds":
      return {
        query: `query PixelPremiumDistributedsAll($first: Int!, $skip: Int!) {
          pixelPremiumDistributeds(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${PIXEL_PREMIUM_DISTRIBUTED_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "pixelPremiumDistributeds",
      };
    case "initializeds":
      return {
        query: `query InitializedsAll($first: Int!, $skip: Int!) {
          initializeds(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${INITIALIZED_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "initializeds",
      };
    case "ownershipTransferreds":
      return {
        query: `query OwnershipTransferredsAll($first: Int!, $skip: Int!) {
          ownershipTransferreds(first: $first, skip: $skip, orderBy: blockTimestamp, orderDirection: desc) {
            ${OWNERSHIP_TRANSFERRED_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "ownershipTransferreds",
      };
    case "inviteUserStats": {
      const inviter = optLowerHex(params, "inviter");
      if (inviter) {
        return {
          query: `query InviteUserStatsByInviter($inviter: Bytes!, $first: Int!, $skip: Int!) {
            inviteUserStats(where: { id: $inviter }, first: $first, skip: $skip, orderBy: updatedAt, orderDirection: desc) {
              ${INVITE_USER_STAT_FIELDS}
            }
          }`,
          variables: { inviter },
          fieldName: "inviteUserStats",
        };
      }
      return {
        query: `query InviteUserStatsAll($first: Int!, $skip: Int!) {
          inviteUserStats(first: $first, skip: $skip, orderBy: updatedAt, orderDirection: desc) {
            ${INVITE_USER_STAT_FIELDS}
          }
        }`,
        variables: {},
        fieldName: "inviteUserStats",
      };
    }
    default:
      throw new Error(`Unsupported collection root field: ${rootField}`);
  }
}

function buildSingleQuery(rootField, idRaw) {
  const fieldName = rootField;

  // Only `pixel` and `inviterInviteeStat` have String ids in this schema.
  const needsLowercaseId =
    fieldName !== "pixel" && fieldName !== "inviterInviteeStat";

  const id = needsLowercaseId ? idRaw.toLowerCase() : idRaw;

  switch (fieldName) {
    case "pixel":
      return {
        query: `query PixelById($id: String!) { pixel(id: $id) { ${PIXEL_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "user":
      return {
        query: `query UserById($id: Bytes!) { user(id: $id) { ${USER_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "boughtPixel":
      return {
        query: `query BoughtPixelById($id: Bytes!) { boughtPixel(id: $id) { ${BOUGHT_PIXEL_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "contributorRewardClaimed":
      return {
        query: `query ContributorRewardClaimedById($id: Bytes!) { contributorRewardClaimed(id: $id) { ${CONTRIBUTOR_REWARD_CLAIMED_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "fomoRewardClaimed":
      return {
        query: `query FomoRewardClaimedById($id: Bytes!) { fomoRewardClaimed(id: $id) { ${FOMO_REWARD_CLAIMED_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "initialized":
      return {
        query: `query InitializedById($id: Bytes!) { initialized(id: $id) { ${INITIALIZED_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "ownershipTransferred":
      return {
        query: `query OwnershipTransferredById($id: Bytes!) { ownershipTransferred(id: $id) { ${OWNERSHIP_TRANSFERRED_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "periodFinalized":
      return {
        query: `query PeriodFinalizedById($id: Bytes!) { periodFinalized(id: $id) { ${PERIOD_FINALIZED_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "pixelPremiumDistributed":
      return {
        query: `query PixelPremiumDistributedById($id: Bytes!) { pixelPremiumDistributed(id: $id) { ${PIXEL_PREMIUM_DISTRIBUTED_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "registered":
      return {
        query: `query RegisteredById($id: Bytes!) { registered(id: $id) { ${REGISTERED_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "batchPixelsBoughtLog":
      return {
        query: `query BatchPixelsBoughtLogById($id: Bytes!) { batchPixelsBoughtLog(id: $id) { ${BATCH_PIXELS_BOUGHT_LOG_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "claimedLog":
      return {
        query: `query ClaimedLogById($id: Bytes!) { claimedLog(id: $id) { ${CLAIMED_LOG_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "inviteUserStat":
      return {
        query: `query InviteUserStatById($id: Bytes!) { inviteUserStat(id: $id) { ${INVITE_USER_STAT_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    case "inviterInviteeStat":
      return {
        query: `query InviterInviteeStatById($id: String!) { inviterInviteeStat(id: $id) { ${INVITER_INVITEE_STAT_FIELDS} } }`,
        variables: { id },
        fieldName,
      };
    default:
      throw new Error(`Unsupported single root field: ${rootField}`);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== "GET") {
      return json(res, 405, { error: "Method Not Allowed" });
    }

    const url = new URL(req.url, `http://localhost:${PORT}`);

    if (url.pathname === "/healthz") {
      return json(res, 200, {
        ok: true,
        subgraphUrl: SUBGRAPH_URL,
        pageSize: PAGE_SIZE,
        maxTotalRows: MAX_TOTAL_ROWS,
      });
    }

    if (url.pathname === "/v1/meta") {
      const data = await fetchGraphQL(
        `query Meta { _meta { block { number } hasIndexingErrors } }`,
        {}
      );
      return json(res, 200, { item: data._meta ?? null });
    }

    const parts = url.pathname.split("/").filter(Boolean);
    // /v1/full/<rootFieldName>
    if (parts[0] === "v1" && parts[1] === "full") {
      const rootFieldToken = parts[2];
      if (!rootFieldToken) {
        return json(res, 400, { error: "Missing collection root field name" });
      }

      let rootField =
        rootFieldToken === "bought-pixels"
          ? "boughtPixels"
          : rootFieldToken === "inviter-invitee-stats"
            ? "inviterInviteeStats"
            : rootFieldToken;

      // Alias: `/v1/full/all-pixels?round=<round>` returns the full pixel set for that round.
      // It must not require `owner`, so we delete the `owner` query param (if any) and require `round`.
      let paramsForQuery = url.searchParams;
      let roundRaw;
      if (rootFieldToken === "all-pixels") {
        rootField = "pixels";

        roundRaw = url.searchParams.get("round");
        if (!roundRaw) {
          return json(res, 400, { error: "Missing required query parameter: round" });
        }

        paramsForQuery = new URLSearchParams(url.searchParams);
        paramsForQuery.delete("owner");
      }

      const { query, variables, fieldName } = buildCollectionQuery(
        rootField,
        paramsForQuery
      );

      if (rootFieldToken === "all-pixels") {
        const cachedRoundKey = String(roundRaw);
        const existing = allPixelsInFlight.get(cachedRoundKey);
        if (existing) {
          const jsonStringValue = await existing;
          return jsonString(res, 200, jsonStringValue);
        }

        const promise = getAllPixelsRoundJsonCached({
          round: cachedRoundKey,
          query,
          variables,
          fieldName,
        }).finally(() => {
          allPixelsInFlight.delete(cachedRoundKey);
        });
        allPixelsInFlight.set(cachedRoundKey, promise);
        const jsonStringValue = await promise;
        return jsonString(res, 200, jsonStringValue);
      }

      let rows = await fetchAllPages({ query, variables, fieldName });

      // Dedup only for `/v1/full/pixels?owner&round`:
      // pagination overlap can cause duplicated Pixel entries in the same response.
      if (rootFieldToken === "pixels") {
        const ownerRaw = url.searchParams.get("owner");
        const roundRaw = url.searchParams.get("round");
        if (ownerRaw && roundRaw) {
          rows = dedupPixelsByIdKeepNewest(rows);
        }
      }

      return json(res, 200, { count: rows.length, items: rows });
    }

    // /v1/<rootFieldName>/<id>
    if (parts[0] === "v1" && parts.length === 3) {
      const rootField = parts[1];
      const idRaw = parts[2];
      if (!idRaw) {
        return json(res, 400, { error: "Missing id in path" });
      }

      const { query, variables, fieldName } = buildSingleQuery(
        rootField,
        idRaw
      );

      const data = await fetchGraphQL(query, variables);
      return json(res, 200, { item: data[fieldName] ?? null });
    }

    return json(res, 404, { error: "Not Found", path: url.pathname });
  } catch (error) {
    return json(res, 400, { error: error.message || "Unexpected error" });
  }
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`dot-pixel-bff listening on :${PORT}`);
});
