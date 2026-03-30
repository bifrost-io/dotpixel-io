export interface Pixel {
  x: number;
  y: number;
  color: string; // hex string e.g. '#FF0000'
  owner?: string;
  price?: bigint; // total price paid (from contract)
}

export interface ContractColor {
  r: number;
  g: number;
  b: number;
}

export type ViewState = 'GAME' | 'DASHBOARD' | 'FAQ';

export type ToolType = 'BRUSH' | 'ERASER' | 'PAN' | 'REFERENCE' | 'EYEDROPPER';

export type PixelViewMode = 'ALL' | 'MINE' | 'HEATMAP';

export interface GameState {
  selectedColor: string;
  zoom: number;
  pan: { x: number; y: number };
  pixels: Map<string, Pixel>;
  selectedPixel: Pixel | null;
  hoveredPixel: { x: number; y: number } | null;
}

// Transaction actions include: single buy, batch buy, claim rewards,
// contributor-claim, fomo-claim, and protocol-fee-claim types.
export interface Transaction {
  id: string;
  time: string;
  action: string;
  amount: string;
  status: 'Success' | 'Failed' | 'Pending';
  type: 'incoming' | 'outgoing' | 'neutral' | 'invitation-claim';
  txHash?: string;
}

// --- Integration Types ---

export interface WalletState {
  isConnected: boolean;
  address: string | null;
  balance: string; // Formatted PAS balance
  connect: () => Promise<void>;
  disconnect: () => void;
}

export interface GlobalGameState {
  roundReady: boolean;
  roundId: bigint;
  fomoRewardPool: bigint;
  contributorRewardPool: bigint;
  roundTimeLeft: number; // Seconds, -1 if FOMO not active
  snapshotTimeLeft: number; // Seconds, -1 if contributor pool not active
  lastPainter: string;
  totalBoughtAmount: bigint;
  fomoPixelThreshold: bigint;
  isFomoActive: boolean;
  isContributorPoolActive: boolean;
}

export interface UserStats {
  // From GraphQL (historical aggregated data)
  totalPoints: bigint;
  pixelCount: number;
  totalBought: number;
  totalSpent: bigint;
  totalClaimed: bigint;
  isRegistered: boolean;
  inviterAddress: string | null;

  // Fomo rewards (from GraphQL)
  fomoRewardTotal: bigint;
  fomoRewardClaimed: bigint;
  fomoRewardUnclaimed: bigint;
  fomoPrincipalTotal: bigint;

  // Contributor rewards (from GraphQL event accumulation)
  contributorRewardClaimed: bigint;

  // Sales (principal from pixel resales, from GraphQL event accumulation)
  salesTotalAmount: bigint;

  // Premium Dividends (from event accumulation)
  premiumDividendsTotal: bigint;

  // Total claimed via claim() — premium + sales + referral combined
  claimTotalAmount: bigint;

  // From on-chain (real-time data)
  pendingRewards: bigint;
  lastClaimedPeriod: bigint;

  // Derived data (from referral queries)
  referralCount?: number; // Number of users invited
}

// --- Modal Types ---

export type ModalType = 'wallet' | 'success' | 'walletDetails' | 'invite' | 'claimSuccess' | 'register';

export interface PurchaseDetails {
  count: number;
  cost: bigint;
  txHash?: string;
  batchCount?: number;
  batchTxHashes?: string[];
}

