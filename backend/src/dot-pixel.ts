import { Address, BigInt, Bytes } from "@graphprotocol/graph-ts"
import {
  BatchPixelsBought as BatchPixelsBoughtEvent,
  BoughtPixel as BoughtPixelEvent,
  Claimed as ClaimedEvent,
  ContributorRewardClaimed as ContributorRewardClaimedEvent,
  FomoRewardClaimed as FomoRewardClaimedEvent,
  Initialized as InitializedEvent,
  OwnershipTransferred as OwnershipTransferredEvent,
  PixelPremiumDistributed as PixelPremiumDistributedEvent,
  PeriodFinalized as PeriodFinalizedEvent,
  Registered as RegisteredEvent,
  DOTPixel,
} from "../generated/DOTPixel/DOTPixel"
import {
  BatchPixelsBoughtLog,
  BoughtPixel,
  ClaimedLog,
  ContributorRewardClaimed,
  FomoRewardClaimed,
  Initialized,
  InviterInviteeStat,
  InviteUserStat,
  OwnershipTransferred,
  PixelPremiumDistributed,
  PixelPremiumDistributedLatest,
  PeriodFinalized,
  Registered,
  Pixel,
  User,
} from "../generated/schema"

// ─── Helpers ───

function getOrCreateUser(address: Bytes, timestamp: BigInt): User {
  let user = User.load(address)
  if (user == null) {
    user = new User(address)
    user.pixelCount = 0
    user.totalBought = 0
    user.totalSpent = BigInt.zero()
    user.totalClaimed = BigInt.zero()
    user.fomoRewardTotal = BigInt.zero()
    user.fomoRewardClaimed = BigInt.zero()
    user.fomoRewardUnclaimed = BigInt.zero()
    user.fomoPrincipalTotal = BigInt.zero()
    user.points = BigInt.zero()
    user.registered = false
    user.inviter = null
    user.lastActive = timestamp
  }
  return user
}

function getOrCreateInviteUserStat(inviter: Bytes, timestamp: BigInt): InviteUserStat {
  let stat = InviteUserStat.load(inviter)
  if (stat == null) {
    stat = new InviteUserStat(inviter)
    stat.totalInviterReward = BigInt.zero()
    stat.updatedAt = timestamp
  }
  return stat
}

function inviterInviteeStatId(inviter: Bytes, invitee: Bytes): string {
  return inviter.toHexString() + "-" + invitee.toHexString()
}

function minBigInt(a: BigInt, b: BigInt): BigInt {
  return a.lt(b) ? a : b
}

/** Shared aggregate updates for one pixel purchase (single buy or one slot in a batch). */
function applyPurchaseToAggregates(
  contract: DOTPixel,
  round: BigInt,
  x: BigInt,
  y: BigInt,
  buyer: Address,
  colorR: i32,
  colorG: i32,
  colorB: i32,
  price: BigInt,
  blockTimestamp: BigInt,
  transactionHash: Bytes,
  refreshBuyerPoints: boolean,
  buyerUserOverride: User | null,
  saveBuyerUser: boolean,
): void {
  let pixelId = round.toString() + "-" + x.toString() + "-" + y.toString()
  let pixel = Pixel.load(pixelId)
  if (pixel == null) {
    pixel = new Pixel(pixelId)
    pixel.round = round
    pixel.x = x
    pixel.y = y
    pixel.buyCount = 0
  } else {
    let oldOwner = pixel.owner
    if (oldOwner != buyer) {
      let oldUser = User.load(oldOwner)
      if (oldUser != null) {
        oldUser.pixelCount = oldUser.pixelCount - 1
        oldUser.save()
      }
    }
  }
  pixel.owner = buyer
  pixel.colorR = colorR
  pixel.colorG = colorG
  pixel.colorB = colorB
  pixel.price = price
  pixel.buyCount = pixel.buyCount + 1
  pixel.lastBoughtAt = blockTimestamp
  pixel.lastTransactionHash = transactionHash
  pixel.save()

  let buyerUser = buyerUserOverride
  if (buyerUser == null) {
    buyerUser = getOrCreateUser(buyer, blockTimestamp)
  }
  buyerUser.pixelCount = buyerUser.pixelCount + 1
  buyerUser.totalBought = buyerUser.totalBought + 1
  buyerUser.totalSpent = buyerUser.totalSpent.plus(price)
  buyerUser.lastActive = blockTimestamp
  if (refreshBuyerPoints) {
    let playerResult = contract.try_players(buyer)
    if (!playerResult.reverted) {
      buyerUser.points = playerResult.value.getPoints()
    }
  }
  if (saveBuyerUser) {
    buyerUser.save()
  }
}

// ─── Event Handlers ───

export function handleBatchPixelsBought(event: BatchPixelsBoughtEvent): void {
  let entity = new BatchPixelsBoughtLog(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.user = event.params.user
  entity.inviter = event.params.inviter
  entity.totalValue = event.params.totalValue
  entity.totalInviterReward = event.params.totalInviterReward
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()

  let stat = getOrCreateInviteUserStat(event.params.inviter, event.block.timestamp)
  stat.totalInviterReward = stat.totalInviterReward.plus(
    event.params.totalInviterReward
  )
  stat.updatedAt = event.block.timestamp
  stat.save()

  if (!event.params.inviter.equals(Address.zero())) {
    let invB = changetype<Bytes>(event.params.inviter)
    let inviteeB = changetype<Bytes>(event.params.user)
    let pairId = inviterInviteeStatId(invB, inviteeB)
    let pairStat = InviterInviteeStat.load(pairId)
    if (pairStat == null) {
      pairStat = new InviterInviteeStat(pairId)
      pairStat.inviter = invB
      pairStat.invitee = inviteeB
      pairStat.joinedAt = event.block.timestamp
      pairStat.totalInviterReward = event.params.totalInviterReward
      pairStat.updatedAt = event.block.timestamp
    } else {
      pairStat.totalInviterReward = pairStat.totalInviterReward.plus(
        event.params.totalInviterReward
      )
      pairStat.updatedAt = event.block.timestamp
    }
    pairStat.save()
  }

  // On-chain batch buys only emit BatchPixelsBought (no per-pixel BoughtPixel logs).
  // Sync Pixel / User from contract state after the event.
  let contract = DOTPixel.bind(event.address)
  let buyer = event.params.user
  let round = event.params.round
  let xs = event.params.x
  let ys = event.params.y
  // Batch handler: we update the buyer aggregate multiple times, but save only once.
  let buyerUser = getOrCreateUser(buyer, event.block.timestamp)
  // If we can't find a matching premium event for a pixel, use this fixed price.
  let fallbackAdjustedPrice = BigInt.fromString("100000000000000000")
  for (let i = 0; i < xs.length; i++) {
    let color = event.params.colors[i]
    let pixelId =
      round.toString() + "-" + xs[i].toString() + "-" + ys[i].toString()
    let latestPremium = PixelPremiumDistributedLatest.load(pixelId)
    let adjustedPrice = fallbackAdjustedPrice
    if (latestPremium != null) {
      // price = lastPrice * 1.35 (integer math)
      adjustedPrice = latestPremium.lastPrice
        .times(BigInt.fromI32(135))
        .div(BigInt.fromI32(100))
    }
    let bpId = event.transaction.hash.concatI32(event.logIndex.toI32() * 1000 + i)
    let bplog = new BoughtPixel(bpId)
    bplog.user = buyer
    bplog.round = round
    bplog.x = xs[i]
    bplog.y = ys[i]
    bplog.colorR = color.r
    bplog.colorG = color.g
    bplog.colorB = color.b
    bplog.price = adjustedPrice
    bplog.blockNumber = event.block.number
    bplog.blockTimestamp = event.block.timestamp
    bplog.transactionHash = event.transaction.hash
    bplog.save()

    applyPurchaseToAggregates(
      contract,
      round,
      xs[i],
      ys[i],
      buyer,
      color.r,
      color.g,
      color.b,
      adjustedPrice,
      event.block.timestamp,
      event.transaction.hash,
      false,
      buyerUser,
      false
    )
  }

  let playerResult = contract.try_players(buyer)
  if (!playerResult.reverted) {
    buyerUser.points = playerResult.value.getPoints()
  }
  buyerUser.save()
}

export function handleClaimed(event: ClaimedEvent): void {
  let entity = new ClaimedLog(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.to = event.params.to
  entity.amount = event.params.amount
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()
}

export function handleBoughtPixel(event: BoughtPixelEvent): void {
  let price = event.params.price

  // 1. Create immutable event log entity
  let entity = new BoughtPixel(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.user = event.params.user
  entity.round = event.params.round
  entity.x = event.params.x
  entity.y = event.params.y
  entity.colorR = event.params.color.r
  entity.colorG = event.params.color.g
  entity.colorB = event.params.color.b
  entity.price = price
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()

  let contract = DOTPixel.bind(event.address)
  applyPurchaseToAggregates(
    contract,
    event.params.round,
    event.params.x,
    event.params.y,
    event.params.user,
    event.params.color.r,
    event.params.color.g,
    event.params.color.b,
    price,
    event.block.timestamp,
    event.transaction.hash,
    true,
    null,
    true
  )
}

export function handleContributorRewardClaimed(
  event: ContributorRewardClaimedEvent
): void {
  // 1. Create immutable event log entity
  let entity = new ContributorRewardClaimed(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.user = event.params.user
  entity.totalReward = event.params.totalReward
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()

  // 2. Update User aggregate entity
  let user = getOrCreateUser(event.params.user, event.block.timestamp)
  user.totalClaimed = user.totalClaimed.plus(event.params.totalReward)
  user.lastActive = event.block.timestamp

  // Refresh on-chain points
  let contract = DOTPixel.bind(event.address)
  let playerResult = contract.try_players(event.params.user)
  if (!playerResult.reverted) {
    user.points = playerResult.value.getPoints()
  }

  user.save()
}

export function handleFomoRewardClaimed(
  event: FomoRewardClaimedEvent
): void {
  // 1. Create immutable event log entity
  let entity = new FomoRewardClaimed(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.user = event.params.user
  entity.totalReward = event.params.totalReward
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()

  // 2. Update User aggregate entity
  let user = getOrCreateUser(event.params.user, event.block.timestamp)
  user.totalClaimed = user.totalClaimed.plus(event.params.totalReward)
  user.fomoRewardClaimed = user.fomoRewardClaimed.plus(event.params.totalReward)
  if (user.fomoRewardTotal.ge(user.fomoRewardClaimed)) {
    user.fomoRewardUnclaimed = user.fomoRewardTotal.minus(user.fomoRewardClaimed)
  } else {
    user.fomoRewardUnclaimed = BigInt.zero()
  }
  user.lastActive = event.block.timestamp

  // Refresh on-chain points
  let contract = DOTPixel.bind(event.address)
  let playerResult = contract.try_players(event.params.user)
  if (!playerResult.reverted) {
    user.points = playerResult.value.getPoints()
  }

  user.save()
}

export function handlePixelPremiumDistributed(
  event: PixelPremiumDistributedEvent
): void {
  // 1. Create immutable event log entity
  let entity = new PixelPremiumDistributed(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.lastOwner = event.params.lastOwner
  entity.round = event.params.round
  entity.x = event.params.x
  entity.y = event.params.y
  entity.lastPrice = event.params.lastPrice
  entity.premiumToSeller = event.params.premiumToSeller
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()

  // Keep a mutable "latest premium" per pixel so batch buys can look up price efficiently.
  let pixelId =
    event.params.round.toString() +
    "-" +
    event.params.x.toString() +
    "-" +
    event.params.y.toString()
  let latest = PixelPremiumDistributedLatest.load(pixelId)
  if (latest == null) {
    latest = new PixelPremiumDistributedLatest(pixelId)
    latest.round = event.params.round
    latest.x = event.params.x
    latest.y = event.params.y
    latest.lastPrice = event.params.lastPrice
    latest.blockNumber = event.block.number
  } else if (event.block.number.ge(latest.blockNumber)) {
    // Choose the record with the biggest blockNumber; same-block updates win in log order.
    latest.lastPrice = event.params.lastPrice
    latest.blockNumber = event.block.number
  }
  latest.save()

  // 2. Update seller User aggregate entity
  let user = getOrCreateUser(event.params.lastOwner, event.block.timestamp)
  user.fomoPrincipalTotal = user.fomoPrincipalTotal.plus(event.params.lastPrice)
  user.fomoRewardTotal = user.fomoRewardTotal.plus(event.params.premiumToSeller)
  if (user.fomoRewardTotal.ge(user.fomoRewardClaimed)) {
    user.fomoRewardUnclaimed = user.fomoRewardTotal.minus(user.fomoRewardClaimed)
  } else {
    user.fomoRewardUnclaimed = BigInt.zero()
  }
  user.lastActive = event.block.timestamp
  user.save()
}

export function handleInitialized(event: InitializedEvent): void {
  let entity = new Initialized(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.version = event.params.version
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()
}

export function handleOwnershipTransferred(
  event: OwnershipTransferredEvent
): void {
  let entity = new OwnershipTransferred(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.previousOwner = event.params.previousOwner
  entity.newOwner = event.params.newOwner
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()
}

export function handlePeriodFinalized(event: PeriodFinalizedEvent): void {
  let entity = new PeriodFinalized(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.periodIndex = event.params.periodIndex
  entity.totalPointsAtEnd = event.params.totalPointsAtEnd
  entity.rewardPoolForThisPeriod = event.params.rewardPoolForThisPeriod
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()
}

export function handleRegistered(event: RegisteredEvent): void {
  // 1. Create immutable event log entity
  let entity = new Registered(
    event.transaction.hash.concatI32(event.logIndex.toI32())
  )
  entity.user = event.params.user
  entity.inviter = event.params.inviter
  entity.blockNumber = event.block.number
  entity.blockTimestamp = event.block.timestamp
  entity.transactionHash = event.transaction.hash
  entity.save()

  // 2. Update User aggregate entity
  let user = getOrCreateUser(event.params.user, event.block.timestamp)
  user.registered = true
  user.inviter = event.params.inviter
  user.lastActive = event.block.timestamp
  user.save()

  if (!event.params.inviter.equals(Address.zero())) {
    let invB = changetype<Bytes>(event.params.inviter)
    let inviteeB = changetype<Bytes>(event.params.user)
    let pairId = inviterInviteeStatId(invB, inviteeB)
    let pairStat = InviterInviteeStat.load(pairId)
    if (pairStat == null) {
      pairStat = new InviterInviteeStat(pairId)
      pairStat.inviter = invB
      pairStat.invitee = inviteeB
      pairStat.joinedAt = event.block.timestamp
      pairStat.totalInviterReward = BigInt.zero()
      pairStat.updatedAt = event.block.timestamp
    } else {
      pairStat.joinedAt = minBigInt(pairStat.joinedAt, event.block.timestamp)
      pairStat.updatedAt = event.block.timestamp
    }
    pairStat.save()
  }
}
