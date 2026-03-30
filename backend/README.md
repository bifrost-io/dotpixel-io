# DOTPixel Subgraph

基于 [The Graph](https://thegraph.com/) 索引 Polkadot Asset Hub EVM Testnet 上的 **DOTPixel** 合约，提供画布像素、交易历史、排行榜等 GraphQL 查询 API。

| 项目 | 值 |
|------|-----|
| 合约地址 | `0x20Ae8a2aa8CcB2a096a8b3510c5c15854A5F74A1` |
| 链 RPC | `https://eth-rpc-testnet.polkadot.io/` |
| Chain ID | `420420417` |
| 起始区块 | `6725175` |

## 架构

```
Polkadot EVM RPC (HTTPS)
        │
   rpc-proxy.js (:8545)       ← Substrate 最终性兼容代理
        │
   graph-node (:8000)         ← GraphQL API
        ├── PostgreSQL (:5432) ← 数据存储
        └── IPFS (:5001)      ← 元数据存储
```

> 所有服务使用 `network_mode: host`，端口直接暴露在主机上。

## 前置条件

- Docker + docker-compose
- Node.js >= 16
- npm

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动 RPC 代理（后台运行）
nohup node rpc-proxy.js > /tmp/rpc-proxy.log 2>&1 &

# 3. 启动基础设施
docker-compose up -d

# 4. 等待 graph-node 就绪（约 1~2 分钟，出现 Syncing 日志即可）
docker logs -f dot-pixel_graph-node_1

# 5. 编译 & 部署 Subgraph
npx graph codegen
npx graph build
npx graph create --node http://localhost:8020/ dot-pixel
npx graph deploy --node http://localhost:8020/ \
  --ipfs http://localhost:5001 \
  --version-label v0.1.0 dot-pixel
```

首次同步约需 2~3 分钟。查看同步状态：

```bash
curl -s http://localhost:8030/graphql -X POST \
  -H "Content-Type: application/json" \
  -d '{"query":"{ indexingStatuses { synced health chains { latestBlock { number } chainHeadBlock { number } } } }"}'
```

`synced: true` 且 `health: "healthy"` 即部署成功。

## GraphQL API

**端点**: `http://localhost:8000/subgraphs/name/dot-pixel`

### 画布全量像素

```graphql
{
  pixels(where: { round: "1" }, first: 1000) {
    x  y  colorR  colorG  colorB  owner  price  buyCount
  }
}
```

### 交易历史

```graphql
{
  boughtPixels(where: { user: "0x..." }, orderBy: blockTimestamp, orderDirection: desc) {
    round  x  y  price  blockTimestamp  transactionHash
  }
  contributorRewardClaimeds(where: { user: "0x..." }, orderBy: blockTimestamp, orderDirection: desc) {
    totalReward  blockTimestamp  transactionHash
  }
  fomoRewardClaimeds(where: { user: "0x..." }, orderBy: blockTimestamp, orderDirection: desc) {
    totalReward  blockTimestamp  transactionHash
  }
  user(id: "0x...") {
    fomoRewardTotal
    fomoRewardClaimed
    fomoRewardUnclaimed
    fomoPrincipalTotal
  }
}
```

### 用户持有像素

```graphql
{
  pixels(where: { owner: "0x...", round: "1" }) {
    x  y  colorR  colorG  colorB  price
  }
}
```

### 排行榜

```graphql
{
  users(orderBy: points, orderDirection: desc, first: 100) {
    id  points  pixelCount  totalBought  totalSpent
  }
}
```

### 价格历史（单个像素）

```graphql
{
  boughtPixels(where: { x: "5", y: "10" }, orderBy: blockTimestamp) {
    price  user  blockTimestamp
  }
}
```

### 热力图

```graphql
{
  pixels(where: { round: "1" }, first: 1000) {
    x  y  buyCount
  }
}
```

## 数据库直连

```bash
psql -h localhost -U graph-node -d graph-node
# 密码: let-me-in
```

主要数据表（`sgd1` schema）：

| 表 | 说明 |
|----|------|
| `pixel` | 画布像素当前状态（可变） |
| `"user"` | 用户聚合数据（可变） |
| `bought_pixel` | 像素购买事件日志 |
| `contributor_reward_claimed` | 贡献者奖励领取事件 |
| `fomo_reward_claimed` | Fomo 奖励领取事件 |
| `registered` | 用户注册事件日志 |
| `period_finalized` | 周期结算事件日志 |

## 端口一览

| 端口 | 服务 | 说明 |
|------|------|------|
| 8545 | rpc-proxy | Polkadot RPC 代理 |
| 8000 | graph-node | GraphQL 查询 |
| 8020 | graph-node | 管理 API |
| 8030 | graph-node | 索引状态 |
| 5001 | IPFS | 元数据存储 |
| 5432 | PostgreSQL | 数据库 |

## 运维

```bash
# 查看 graph-node 日志
docker logs -f dot-pixel_graph-node_1

# 查看 RPC 代理日志
tail -f /tmp/rpc-proxy.log

# 重启 graph-node
docker-compose restart graph-node

# 更新 Subgraph 代码后重新部署
npx graph codegen && npx graph build
npx graph deploy --node http://localhost:8020/ \
  --ipfs http://localhost:5001 \
  --version-label v0.2.0 dot-pixel

# 完全重置（清空数据重新同步）
docker-compose down
sudo rm -rf ./data/postgres
docker-compose up -d
# 等待就绪后重新 create + deploy
```

## Polkadot 兼容说明

`rpc-proxy.js` 解决了 graph-node 与 Polkadot Asset Hub EVM 的三个不兼容问题：

1. **无创世区块** — `eth_getBlockByNumber("0x0")` 返回 null，代理改写为 `"earliest"` 并将返回的 block number 修正为 `"0x0"`
2. **Substrate 最终性** — 区块 hash 在最终确认前会变化，代理将 `"latest"` 改写为 `"finalized"`，只返回稳定区块
3. **Hash 回退** — 当 `eth_getBlockByHash` 因 hash 过期返回 null 时，使用缓存的 hash→number 映射按 number 重新查询

`graph-node-config.toml` 中 `features = ["archive"]` 用于支持映射代码中的 `Contract.bind()` 合约调用。
