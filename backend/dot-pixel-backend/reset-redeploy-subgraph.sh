#!/usr/bin/env bash
set -euo pipefail

# One-shot reset and redeploy for local graph-node setup.
# WARNING: this deletes ./data/postgres permanently.

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

SUBGRAPH_NAME="${SUBGRAPH_NAME:-dot-pixel}"
VERSION_LABEL="${VERSION_LABEL:-v0.1.0}"
START_RPC_PROXY="${START_RPC_PROXY:-0}" # set to 1 to auto-start rpc-proxy.js
SKIP_CONFIRM="${SKIP_CONFIRM:-0}"       # set to 1 to skip interactive prompt

echo "Repo: $REPO_DIR"
echo "Subgraph: $SUBGRAPH_NAME"
echo "Version: $VERSION_LABEL"
echo "Will run:"
echo "  1) docker-compose down"
echo "  2) rm -rf ./data/postgres"
echo "  3) docker-compose up -d"
echo "  4) (optional) start rpc-proxy.js"
echo "  5) codegen/build/create/deploy"
echo

if [[ "$SKIP_CONFIRM" != "1" ]]; then
  read -r -p "Continue and DELETE ./data/postgres? [y/N] " ans
  if [[ "${ans,,}" != "y" ]]; then
    echo "Cancelled."
    exit 0
  fi
fi

echo "==> Stopping services"
docker-compose down

echo "==> Deleting local postgres data"
rm -rf ./data/postgres
rm -rf ./data

echo "==> Starting services"
docker-compose up -d

if [[ "$START_RPC_PROXY" == "1" ]]; then
  echo "==> Stopping existing rpc-proxy.js (if any)"
  if pgrep -f "[n]ode rpc-proxy.js" >/dev/null 2>&1; then
    pkill -f "[n]ode rpc-proxy.js"
    sleep 1
  fi

  echo "==> Starting rpc-proxy.js in background"
  nohup node rpc-proxy.js > /tmp/rpc-proxy.log 2>&1 &
  echo "rpc-proxy log: /tmp/rpc-proxy.log"
fi

echo "==> Waiting for graph-node index-node API (:8030/graphql)"
for i in {1..60}; do
  if curl -s http://localhost:8030/graphql \
    -X POST \
    -H "Content-Type: application/json" \
    -d '{"query":"{ apiVersions }"}' >/dev/null 2>&1; then
    echo "graph-node is up."
    break
  fi
  if [[ "$i" -eq 60 ]]; then
    echo "Timed out waiting for graph-node on :8030/graphql"
    exit 1
  fi
  sleep 2
done

echo "==> Generating and building subgraph"
npx graph codegen
npx graph build

echo "==> Creating subgraph (ignore if already exists)"
if ! npx graph create --node http://localhost:8020/ "$SUBGRAPH_NAME"; then
  echo "graph create failed (possibly already exists), continuing to deploy..."
fi

echo "==> Deploying subgraph"
npx graph deploy --node http://localhost:8020/ \
  --ipfs http://localhost:5001 \
  --version-label "$VERSION_LABEL" \
  "$SUBGRAPH_NAME"

echo "==> Done"
echo "Check sync status:"
echo "curl -s http://localhost:8030/graphql -X POST -H 'Content-Type: application/json' -d '{\"query\":\"{ indexingStatuses { synced health chains { latestBlock { number } chainHeadBlock { number } } } }\"}'"
