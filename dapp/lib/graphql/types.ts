/* eslint-disable @typescript-eslint/no-unused-vars */
// Auto-generated types from GraphQL schema (urql hooks removed, using graphql-request instead)
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  BigDecimal: { input: any; output: any; }
  BigInt: { input: bigint; output: bigint; }
  Bytes: { input: string; output: string; }
  Int8: { input: any; output: any; }
};

export type BlockChangedFilter = {
  number_gte: Scalars['Int']['input'];
};

export type Block_Height = {
  hash?: InputMaybe<Scalars['Bytes']['input']>;
  number?: InputMaybe<Scalars['Int']['input']>;
  number_gte?: InputMaybe<Scalars['Int']['input']>;
};

export type BoughtPixel = {
  __typename?: 'BoughtPixel';
  blockNumber: Scalars['BigInt']['output'];
  blockTimestamp: Scalars['BigInt']['output'];
  colorB: Scalars['Int']['output'];
  colorG: Scalars['Int']['output'];
  colorR: Scalars['Int']['output'];
  id: Scalars['Bytes']['output'];
  price: Scalars['BigInt']['output'];
  round: Scalars['BigInt']['output'];
  transactionHash: Scalars['Bytes']['output'];
  user: Scalars['Bytes']['output'];
  x: Scalars['BigInt']['output'];
  y: Scalars['BigInt']['output'];
};

export type BoughtPixel_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<BoughtPixel_Filter>>>;
  blockNumber?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockNumber_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  colorB?: InputMaybe<Scalars['Int']['input']>;
  colorB_gt?: InputMaybe<Scalars['Int']['input']>;
  colorB_gte?: InputMaybe<Scalars['Int']['input']>;
  colorB_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorB_lt?: InputMaybe<Scalars['Int']['input']>;
  colorB_lte?: InputMaybe<Scalars['Int']['input']>;
  colorB_not?: InputMaybe<Scalars['Int']['input']>;
  colorB_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorG?: InputMaybe<Scalars['Int']['input']>;
  colorG_gt?: InputMaybe<Scalars['Int']['input']>;
  colorG_gte?: InputMaybe<Scalars['Int']['input']>;
  colorG_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorG_lt?: InputMaybe<Scalars['Int']['input']>;
  colorG_lte?: InputMaybe<Scalars['Int']['input']>;
  colorG_not?: InputMaybe<Scalars['Int']['input']>;
  colorG_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorR?: InputMaybe<Scalars['Int']['input']>;
  colorR_gt?: InputMaybe<Scalars['Int']['input']>;
  colorR_gte?: InputMaybe<Scalars['Int']['input']>;
  colorR_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorR_lt?: InputMaybe<Scalars['Int']['input']>;
  colorR_lte?: InputMaybe<Scalars['Int']['input']>;
  colorR_not?: InputMaybe<Scalars['Int']['input']>;
  colorR_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<BoughtPixel_Filter>>>;
  price?: InputMaybe<Scalars['BigInt']['input']>;
  price_gt?: InputMaybe<Scalars['BigInt']['input']>;
  price_gte?: InputMaybe<Scalars['BigInt']['input']>;
  price_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  price_lt?: InputMaybe<Scalars['BigInt']['input']>;
  price_lte?: InputMaybe<Scalars['BigInt']['input']>;
  price_not?: InputMaybe<Scalars['BigInt']['input']>;
  price_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  round?: InputMaybe<Scalars['BigInt']['input']>;
  round_gt?: InputMaybe<Scalars['BigInt']['input']>;
  round_gte?: InputMaybe<Scalars['BigInt']['input']>;
  round_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  round_lt?: InputMaybe<Scalars['BigInt']['input']>;
  round_lte?: InputMaybe<Scalars['BigInt']['input']>;
  round_not?: InputMaybe<Scalars['BigInt']['input']>;
  round_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  transactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user?: InputMaybe<Scalars['Bytes']['input']>;
  user_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_gt?: InputMaybe<Scalars['Bytes']['input']>;
  user_gte?: InputMaybe<Scalars['Bytes']['input']>;
  user_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user_lt?: InputMaybe<Scalars['Bytes']['input']>;
  user_lte?: InputMaybe<Scalars['Bytes']['input']>;
  user_not?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  x?: InputMaybe<Scalars['BigInt']['input']>;
  x_gt?: InputMaybe<Scalars['BigInt']['input']>;
  x_gte?: InputMaybe<Scalars['BigInt']['input']>;
  x_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  x_lt?: InputMaybe<Scalars['BigInt']['input']>;
  x_lte?: InputMaybe<Scalars['BigInt']['input']>;
  x_not?: InputMaybe<Scalars['BigInt']['input']>;
  x_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  y?: InputMaybe<Scalars['BigInt']['input']>;
  y_gt?: InputMaybe<Scalars['BigInt']['input']>;
  y_gte?: InputMaybe<Scalars['BigInt']['input']>;
  y_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  y_lt?: InputMaybe<Scalars['BigInt']['input']>;
  y_lte?: InputMaybe<Scalars['BigInt']['input']>;
  y_not?: InputMaybe<Scalars['BigInt']['input']>;
  y_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
};

export enum BoughtPixel_OrderBy {
  BlockNumber = 'blockNumber',
  BlockTimestamp = 'blockTimestamp',
  ColorB = 'colorB',
  ColorG = 'colorG',
  ColorR = 'colorR',
  Id = 'id',
  Price = 'price',
  Round = 'round',
  TransactionHash = 'transactionHash',
  User = 'user',
  X = 'x',
  Y = 'y'
}

export type ContributorRewardClaimed = {
  __typename?: 'ContributorRewardClaimed';
  blockNumber: Scalars['BigInt']['output'];
  blockTimestamp: Scalars['BigInt']['output'];
  id: Scalars['Bytes']['output'];
  totalReward: Scalars['BigInt']['output'];
  transactionHash: Scalars['Bytes']['output'];
  user: Scalars['Bytes']['output'];
};

export type ContributorRewardClaimed_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<ContributorRewardClaimed_Filter>>>;
  blockNumber?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockNumber_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<ContributorRewardClaimed_Filter>>>;
  totalReward?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_gt?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_gte?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  totalReward_lt?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_lte?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_not?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  transactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user?: InputMaybe<Scalars['Bytes']['input']>;
  user_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_gt?: InputMaybe<Scalars['Bytes']['input']>;
  user_gte?: InputMaybe<Scalars['Bytes']['input']>;
  user_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user_lt?: InputMaybe<Scalars['Bytes']['input']>;
  user_lte?: InputMaybe<Scalars['Bytes']['input']>;
  user_not?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
};

export enum ContributorRewardClaimed_OrderBy {
  BlockNumber = 'blockNumber',
  BlockTimestamp = 'blockTimestamp',
  Id = 'id',
  TotalReward = 'totalReward',
  TransactionHash = 'transactionHash',
  User = 'user'
}

export type FomoRewardClaimed = {
  __typename?: 'FomoRewardClaimed';
  blockNumber: Scalars['BigInt']['output'];
  blockTimestamp: Scalars['BigInt']['output'];
  id: Scalars['Bytes']['output'];
  totalReward: Scalars['BigInt']['output'];
  transactionHash: Scalars['Bytes']['output'];
  user: Scalars['Bytes']['output'];
};

export type FomoRewardClaimed_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<FomoRewardClaimed_Filter>>>;
  blockNumber?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockNumber_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<FomoRewardClaimed_Filter>>>;
  totalReward?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_gt?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_gte?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  totalReward_lt?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_lte?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_not?: InputMaybe<Scalars['BigInt']['input']>;
  totalReward_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  transactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user?: InputMaybe<Scalars['Bytes']['input']>;
  user_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_gt?: InputMaybe<Scalars['Bytes']['input']>;
  user_gte?: InputMaybe<Scalars['Bytes']['input']>;
  user_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user_lt?: InputMaybe<Scalars['Bytes']['input']>;
  user_lte?: InputMaybe<Scalars['Bytes']['input']>;
  user_not?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
};

export enum FomoRewardClaimed_OrderBy {
  BlockNumber = 'blockNumber',
  BlockTimestamp = 'blockTimestamp',
  Id = 'id',
  TotalReward = 'totalReward',
  TransactionHash = 'transactionHash',
  User = 'user'
}

export type Initialized = {
  __typename?: 'Initialized';
  blockNumber: Scalars['BigInt']['output'];
  blockTimestamp: Scalars['BigInt']['output'];
  id: Scalars['Bytes']['output'];
  transactionHash: Scalars['Bytes']['output'];
  version: Scalars['BigInt']['output'];
};

export type Initialized_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<Initialized_Filter>>>;
  blockNumber?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockNumber_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<Initialized_Filter>>>;
  transactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  version?: InputMaybe<Scalars['BigInt']['input']>;
  version_gt?: InputMaybe<Scalars['BigInt']['input']>;
  version_gte?: InputMaybe<Scalars['BigInt']['input']>;
  version_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  version_lt?: InputMaybe<Scalars['BigInt']['input']>;
  version_lte?: InputMaybe<Scalars['BigInt']['input']>;
  version_not?: InputMaybe<Scalars['BigInt']['input']>;
  version_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
};

export enum Initialized_OrderBy {
  BlockNumber = 'blockNumber',
  BlockTimestamp = 'blockTimestamp',
  Id = 'id',
  TransactionHash = 'transactionHash',
  Version = 'version'
}

/** Defines the order direction, either ascending or descending */
export enum OrderDirection {
  Asc = 'asc',
  Desc = 'desc'
}

export type OwnershipTransferred = {
  __typename?: 'OwnershipTransferred';
  blockNumber: Scalars['BigInt']['output'];
  blockTimestamp: Scalars['BigInt']['output'];
  id: Scalars['Bytes']['output'];
  newOwner: Scalars['Bytes']['output'];
  previousOwner: Scalars['Bytes']['output'];
  transactionHash: Scalars['Bytes']['output'];
};

export type OwnershipTransferred_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<OwnershipTransferred_Filter>>>;
  blockNumber?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockNumber_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  newOwner?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_contains?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_gt?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_gte?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  newOwner_lt?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_lte?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_not?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  newOwner_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<OwnershipTransferred_Filter>>>;
  previousOwner?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_contains?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_gt?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_gte?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  previousOwner_lt?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_lte?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_not?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  previousOwner_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
};

export enum OwnershipTransferred_OrderBy {
  BlockNumber = 'blockNumber',
  BlockTimestamp = 'blockTimestamp',
  Id = 'id',
  NewOwner = 'newOwner',
  PreviousOwner = 'previousOwner',
  TransactionHash = 'transactionHash'
}

export type PeriodFinalized = {
  __typename?: 'PeriodFinalized';
  blockNumber: Scalars['BigInt']['output'];
  blockTimestamp: Scalars['BigInt']['output'];
  id: Scalars['Bytes']['output'];
  periodIndex: Scalars['BigInt']['output'];
  rewardPoolForThisPeriod: Scalars['BigInt']['output'];
  totalPointsAtEnd: Scalars['BigInt']['output'];
  transactionHash: Scalars['Bytes']['output'];
};

export type PeriodFinalized_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<PeriodFinalized_Filter>>>;
  blockNumber?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockNumber_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<PeriodFinalized_Filter>>>;
  periodIndex?: InputMaybe<Scalars['BigInt']['input']>;
  periodIndex_gt?: InputMaybe<Scalars['BigInt']['input']>;
  periodIndex_gte?: InputMaybe<Scalars['BigInt']['input']>;
  periodIndex_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  periodIndex_lt?: InputMaybe<Scalars['BigInt']['input']>;
  periodIndex_lte?: InputMaybe<Scalars['BigInt']['input']>;
  periodIndex_not?: InputMaybe<Scalars['BigInt']['input']>;
  periodIndex_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  rewardPoolForThisPeriod?: InputMaybe<Scalars['BigInt']['input']>;
  rewardPoolForThisPeriod_gt?: InputMaybe<Scalars['BigInt']['input']>;
  rewardPoolForThisPeriod_gte?: InputMaybe<Scalars['BigInt']['input']>;
  rewardPoolForThisPeriod_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  rewardPoolForThisPeriod_lt?: InputMaybe<Scalars['BigInt']['input']>;
  rewardPoolForThisPeriod_lte?: InputMaybe<Scalars['BigInt']['input']>;
  rewardPoolForThisPeriod_not?: InputMaybe<Scalars['BigInt']['input']>;
  rewardPoolForThisPeriod_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  totalPointsAtEnd?: InputMaybe<Scalars['BigInt']['input']>;
  totalPointsAtEnd_gt?: InputMaybe<Scalars['BigInt']['input']>;
  totalPointsAtEnd_gte?: InputMaybe<Scalars['BigInt']['input']>;
  totalPointsAtEnd_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  totalPointsAtEnd_lt?: InputMaybe<Scalars['BigInt']['input']>;
  totalPointsAtEnd_lte?: InputMaybe<Scalars['BigInt']['input']>;
  totalPointsAtEnd_not?: InputMaybe<Scalars['BigInt']['input']>;
  totalPointsAtEnd_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  transactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
};

export enum PeriodFinalized_OrderBy {
  BlockNumber = 'blockNumber',
  BlockTimestamp = 'blockTimestamp',
  Id = 'id',
  PeriodIndex = 'periodIndex',
  RewardPoolForThisPeriod = 'rewardPoolForThisPeriod',
  TotalPointsAtEnd = 'totalPointsAtEnd',
  TransactionHash = 'transactionHash'
}

export type Pixel = {
  __typename?: 'Pixel';
  buyCount: Scalars['Int']['output'];
  colorB: Scalars['Int']['output'];
  colorG: Scalars['Int']['output'];
  colorR: Scalars['Int']['output'];
  id: Scalars['String']['output'];
  lastBoughtAt: Scalars['BigInt']['output'];
  lastTransactionHash: Scalars['Bytes']['output'];
  owner: Scalars['Bytes']['output'];
  price: Scalars['BigInt']['output'];
  round: Scalars['BigInt']['output'];
  x: Scalars['BigInt']['output'];
  y: Scalars['BigInt']['output'];
};

export type Pixel_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<Pixel_Filter>>>;
  buyCount?: InputMaybe<Scalars['Int']['input']>;
  buyCount_gt?: InputMaybe<Scalars['Int']['input']>;
  buyCount_gte?: InputMaybe<Scalars['Int']['input']>;
  buyCount_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  buyCount_lt?: InputMaybe<Scalars['Int']['input']>;
  buyCount_lte?: InputMaybe<Scalars['Int']['input']>;
  buyCount_not?: InputMaybe<Scalars['Int']['input']>;
  buyCount_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorB?: InputMaybe<Scalars['Int']['input']>;
  colorB_gt?: InputMaybe<Scalars['Int']['input']>;
  colorB_gte?: InputMaybe<Scalars['Int']['input']>;
  colorB_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorB_lt?: InputMaybe<Scalars['Int']['input']>;
  colorB_lte?: InputMaybe<Scalars['Int']['input']>;
  colorB_not?: InputMaybe<Scalars['Int']['input']>;
  colorB_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorG?: InputMaybe<Scalars['Int']['input']>;
  colorG_gt?: InputMaybe<Scalars['Int']['input']>;
  colorG_gte?: InputMaybe<Scalars['Int']['input']>;
  colorG_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorG_lt?: InputMaybe<Scalars['Int']['input']>;
  colorG_lte?: InputMaybe<Scalars['Int']['input']>;
  colorG_not?: InputMaybe<Scalars['Int']['input']>;
  colorG_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorR?: InputMaybe<Scalars['Int']['input']>;
  colorR_gt?: InputMaybe<Scalars['Int']['input']>;
  colorR_gte?: InputMaybe<Scalars['Int']['input']>;
  colorR_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  colorR_lt?: InputMaybe<Scalars['Int']['input']>;
  colorR_lte?: InputMaybe<Scalars['Int']['input']>;
  colorR_not?: InputMaybe<Scalars['Int']['input']>;
  colorR_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  id?: InputMaybe<Scalars['String']['input']>;
  id_contains?: InputMaybe<Scalars['String']['input']>;
  id_contains_nocase?: InputMaybe<Scalars['String']['input']>;
  id_ends_with?: InputMaybe<Scalars['String']['input']>;
  id_ends_with_nocase?: InputMaybe<Scalars['String']['input']>;
  id_gt?: InputMaybe<Scalars['String']['input']>;
  id_gte?: InputMaybe<Scalars['String']['input']>;
  id_in?: InputMaybe<Array<Scalars['String']['input']>>;
  id_lt?: InputMaybe<Scalars['String']['input']>;
  id_lte?: InputMaybe<Scalars['String']['input']>;
  id_not?: InputMaybe<Scalars['String']['input']>;
  id_not_contains?: InputMaybe<Scalars['String']['input']>;
  id_not_contains_nocase?: InputMaybe<Scalars['String']['input']>;
  id_not_ends_with?: InputMaybe<Scalars['String']['input']>;
  id_not_ends_with_nocase?: InputMaybe<Scalars['String']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['String']['input']>>;
  id_not_starts_with?: InputMaybe<Scalars['String']['input']>;
  id_not_starts_with_nocase?: InputMaybe<Scalars['String']['input']>;
  id_starts_with?: InputMaybe<Scalars['String']['input']>;
  id_starts_with_nocase?: InputMaybe<Scalars['String']['input']>;
  lastBoughtAt?: InputMaybe<Scalars['BigInt']['input']>;
  lastBoughtAt_gt?: InputMaybe<Scalars['BigInt']['input']>;
  lastBoughtAt_gte?: InputMaybe<Scalars['BigInt']['input']>;
  lastBoughtAt_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  lastBoughtAt_lt?: InputMaybe<Scalars['BigInt']['input']>;
  lastBoughtAt_lte?: InputMaybe<Scalars['BigInt']['input']>;
  lastBoughtAt_not?: InputMaybe<Scalars['BigInt']['input']>;
  lastBoughtAt_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  lastTransactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  lastTransactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  lastTransactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<Pixel_Filter>>>;
  owner?: InputMaybe<Scalars['Bytes']['input']>;
  owner_contains?: InputMaybe<Scalars['Bytes']['input']>;
  owner_gt?: InputMaybe<Scalars['Bytes']['input']>;
  owner_gte?: InputMaybe<Scalars['Bytes']['input']>;
  owner_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  owner_lt?: InputMaybe<Scalars['Bytes']['input']>;
  owner_lte?: InputMaybe<Scalars['Bytes']['input']>;
  owner_not?: InputMaybe<Scalars['Bytes']['input']>;
  owner_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  owner_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  price?: InputMaybe<Scalars['BigInt']['input']>;
  price_gt?: InputMaybe<Scalars['BigInt']['input']>;
  price_gte?: InputMaybe<Scalars['BigInt']['input']>;
  price_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  price_lt?: InputMaybe<Scalars['BigInt']['input']>;
  price_lte?: InputMaybe<Scalars['BigInt']['input']>;
  price_not?: InputMaybe<Scalars['BigInt']['input']>;
  price_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  round?: InputMaybe<Scalars['BigInt']['input']>;
  round_gt?: InputMaybe<Scalars['BigInt']['input']>;
  round_gte?: InputMaybe<Scalars['BigInt']['input']>;
  round_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  round_lt?: InputMaybe<Scalars['BigInt']['input']>;
  round_lte?: InputMaybe<Scalars['BigInt']['input']>;
  round_not?: InputMaybe<Scalars['BigInt']['input']>;
  round_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  x?: InputMaybe<Scalars['BigInt']['input']>;
  x_gt?: InputMaybe<Scalars['BigInt']['input']>;
  x_gte?: InputMaybe<Scalars['BigInt']['input']>;
  x_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  x_lt?: InputMaybe<Scalars['BigInt']['input']>;
  x_lte?: InputMaybe<Scalars['BigInt']['input']>;
  x_not?: InputMaybe<Scalars['BigInt']['input']>;
  x_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  y?: InputMaybe<Scalars['BigInt']['input']>;
  y_gt?: InputMaybe<Scalars['BigInt']['input']>;
  y_gte?: InputMaybe<Scalars['BigInt']['input']>;
  y_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  y_lt?: InputMaybe<Scalars['BigInt']['input']>;
  y_lte?: InputMaybe<Scalars['BigInt']['input']>;
  y_not?: InputMaybe<Scalars['BigInt']['input']>;
  y_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
};

export enum Pixel_OrderBy {
  BuyCount = 'buyCount',
  ColorB = 'colorB',
  ColorG = 'colorG',
  ColorR = 'colorR',
  Id = 'id',
  LastBoughtAt = 'lastBoughtAt',
  LastTransactionHash = 'lastTransactionHash',
  Owner = 'owner',
  Price = 'price',
  Round = 'round',
  X = 'x',
  Y = 'y'
}

export type Query = {
  __typename?: 'Query';
  /** Access to subgraph metadata */
  _meta?: Maybe<_Meta_>;
  boughtPixel?: Maybe<BoughtPixel>;
  boughtPixels: Array<BoughtPixel>;
  contributorRewardClaimed?: Maybe<ContributorRewardClaimed>;
  contributorRewardClaimeds: Array<ContributorRewardClaimed>;
  fomoRewardClaimed?: Maybe<FomoRewardClaimed>;
  fomoRewardClaimeds: Array<FomoRewardClaimed>;
  initialized?: Maybe<Initialized>;
  initializeds: Array<Initialized>;
  ownershipTransferred?: Maybe<OwnershipTransferred>;
  ownershipTransferreds: Array<OwnershipTransferred>;
  periodFinalized?: Maybe<PeriodFinalized>;
  periodFinalizeds: Array<PeriodFinalized>;
  pixel?: Maybe<Pixel>;
  pixels: Array<Pixel>;
  registered?: Maybe<Registered>;
  registereds: Array<Registered>;
  user?: Maybe<User>;
  users: Array<User>;
};


export type Query_MetaArgs = {
  block?: InputMaybe<Block_Height>;
};


export type QueryBoughtPixelArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryBoughtPixelsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<BoughtPixel_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<BoughtPixel_Filter>;
};


export type QueryContributorRewardClaimedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryContributorRewardClaimedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<ContributorRewardClaimed_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<ContributorRewardClaimed_Filter>;
};


export type QueryFomoRewardClaimedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryFomoRewardClaimedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<FomoRewardClaimed_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<FomoRewardClaimed_Filter>;
};


export type QueryInitializedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryInitializedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<Initialized_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<Initialized_Filter>;
};


export type QueryOwnershipTransferredArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryOwnershipTransferredsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<OwnershipTransferred_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<OwnershipTransferred_Filter>;
};


export type QueryPeriodFinalizedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryPeriodFinalizedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<PeriodFinalized_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<PeriodFinalized_Filter>;
};


export type QueryPixelArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryPixelsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<Pixel_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<Pixel_Filter>;
};


export type QueryRegisteredArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryRegisteredsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<Registered_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<Registered_Filter>;
};


export type QueryUserArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type QueryUsersArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<User_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<User_Filter>;
};

export type Registered = {
  __typename?: 'Registered';
  blockNumber: Scalars['BigInt']['output'];
  blockTimestamp: Scalars['BigInt']['output'];
  id: Scalars['Bytes']['output'];
  inviter: Scalars['Bytes']['output'];
  transactionHash: Scalars['Bytes']['output'];
  user: Scalars['Bytes']['output'];
};

export type Registered_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<Registered_Filter>>>;
  blockNumber?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockNumber_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockNumber_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_gte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  blockTimestamp_lt?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_lte?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not?: InputMaybe<Scalars['BigInt']['input']>;
  blockTimestamp_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  inviter?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_contains?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_gt?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_gte?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  inviter_lt?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_lte?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_not?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  or?: InputMaybe<Array<InputMaybe<Registered_Filter>>>;
  transactionHash?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_gte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  transactionHash_lt?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_lte?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  transactionHash_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user?: InputMaybe<Scalars['Bytes']['input']>;
  user_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_gt?: InputMaybe<Scalars['Bytes']['input']>;
  user_gte?: InputMaybe<Scalars['Bytes']['input']>;
  user_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  user_lt?: InputMaybe<Scalars['Bytes']['input']>;
  user_lte?: InputMaybe<Scalars['Bytes']['input']>;
  user_not?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  user_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
};

export enum Registered_OrderBy {
  BlockNumber = 'blockNumber',
  BlockTimestamp = 'blockTimestamp',
  Id = 'id',
  Inviter = 'inviter',
  TransactionHash = 'transactionHash',
  User = 'user'
}

export type Subscription = {
  __typename?: 'Subscription';
  /** Access to subgraph metadata */
  _meta?: Maybe<_Meta_>;
  boughtPixel?: Maybe<BoughtPixel>;
  boughtPixels: Array<BoughtPixel>;
  contributorRewardClaimed?: Maybe<ContributorRewardClaimed>;
  contributorRewardClaimeds: Array<ContributorRewardClaimed>;
  fomoRewardClaimed?: Maybe<FomoRewardClaimed>;
  fomoRewardClaimeds: Array<FomoRewardClaimed>;
  initialized?: Maybe<Initialized>;
  initializeds: Array<Initialized>;
  ownershipTransferred?: Maybe<OwnershipTransferred>;
  ownershipTransferreds: Array<OwnershipTransferred>;
  periodFinalized?: Maybe<PeriodFinalized>;
  periodFinalizeds: Array<PeriodFinalized>;
  pixel?: Maybe<Pixel>;
  pixels: Array<Pixel>;
  registered?: Maybe<Registered>;
  registereds: Array<Registered>;
  user?: Maybe<User>;
  users: Array<User>;
};


export type Subscription_MetaArgs = {
  block?: InputMaybe<Block_Height>;
};


export type SubscriptionBoughtPixelArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionBoughtPixelsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<BoughtPixel_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<BoughtPixel_Filter>;
};


export type SubscriptionContributorRewardClaimedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionContributorRewardClaimedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<ContributorRewardClaimed_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<ContributorRewardClaimed_Filter>;
};


export type SubscriptionFomoRewardClaimedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionFomoRewardClaimedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<FomoRewardClaimed_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<FomoRewardClaimed_Filter>;
};


export type SubscriptionInitializedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionInitializedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<Initialized_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<Initialized_Filter>;
};


export type SubscriptionOwnershipTransferredArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionOwnershipTransferredsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<OwnershipTransferred_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<OwnershipTransferred_Filter>;
};


export type SubscriptionPeriodFinalizedArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionPeriodFinalizedsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<PeriodFinalized_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<PeriodFinalized_Filter>;
};


export type SubscriptionPixelArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionPixelsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<Pixel_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<Pixel_Filter>;
};


export type SubscriptionRegisteredArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionRegisteredsArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<Registered_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<Registered_Filter>;
};


export type SubscriptionUserArgs = {
  block?: InputMaybe<Block_Height>;
  id: Scalars['ID']['input'];
  subgraphError?: _SubgraphErrorPolicy_;
};


export type SubscriptionUsersArgs = {
  block?: InputMaybe<Block_Height>;
  first?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<User_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  subgraphError?: _SubgraphErrorPolicy_;
  where?: InputMaybe<User_Filter>;
};

export type User = {
  __typename?: 'User';
  id: Scalars['Bytes']['output'];
  inviter?: Maybe<Scalars['Bytes']['output']>;
  lastActive: Scalars['BigInt']['output'];
  pixelCount: Scalars['Int']['output'];
  points: Scalars['BigInt']['output'];
  registered: Scalars['Boolean']['output'];
  totalBought: Scalars['Int']['output'];
  totalClaimed: Scalars['BigInt']['output'];
  totalSpent: Scalars['BigInt']['output'];
  fomoRewardTotal?: Maybe<Scalars['BigInt']['output']>;
  fomoRewardClaimed?: Maybe<Scalars['BigInt']['output']>;
  fomoRewardUnclaimed?: Maybe<Scalars['BigInt']['output']>;
  fomoPrincipalTotal?: Maybe<Scalars['BigInt']['output']>;
};

export type User_Filter = {
  /** Filter for the block changed event. */
  _change_block?: InputMaybe<BlockChangedFilter>;
  and?: InputMaybe<Array<InputMaybe<User_Filter>>>;
  id?: InputMaybe<Scalars['Bytes']['input']>;
  id_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_gt?: InputMaybe<Scalars['Bytes']['input']>;
  id_gte?: InputMaybe<Scalars['Bytes']['input']>;
  id_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  id_lt?: InputMaybe<Scalars['Bytes']['input']>;
  id_lte?: InputMaybe<Scalars['Bytes']['input']>;
  id_not?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  id_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  inviter?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_contains?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_gt?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_gte?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  inviter_lt?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_lte?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_not?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_not_contains?: InputMaybe<Scalars['Bytes']['input']>;
  inviter_not_in?: InputMaybe<Array<Scalars['Bytes']['input']>>;
  lastActive?: InputMaybe<Scalars['BigInt']['input']>;
  lastActive_gt?: InputMaybe<Scalars['BigInt']['input']>;
  lastActive_gte?: InputMaybe<Scalars['BigInt']['input']>;
  lastActive_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  lastActive_lt?: InputMaybe<Scalars['BigInt']['input']>;
  lastActive_lte?: InputMaybe<Scalars['BigInt']['input']>;
  lastActive_not?: InputMaybe<Scalars['BigInt']['input']>;
  lastActive_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  or?: InputMaybe<Array<InputMaybe<User_Filter>>>;
  pixelCount?: InputMaybe<Scalars['Int']['input']>;
  pixelCount_gt?: InputMaybe<Scalars['Int']['input']>;
  pixelCount_gte?: InputMaybe<Scalars['Int']['input']>;
  pixelCount_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  pixelCount_lt?: InputMaybe<Scalars['Int']['input']>;
  pixelCount_lte?: InputMaybe<Scalars['Int']['input']>;
  pixelCount_not?: InputMaybe<Scalars['Int']['input']>;
  pixelCount_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  points?: InputMaybe<Scalars['BigInt']['input']>;
  points_gt?: InputMaybe<Scalars['BigInt']['input']>;
  points_gte?: InputMaybe<Scalars['BigInt']['input']>;
  points_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  points_lt?: InputMaybe<Scalars['BigInt']['input']>;
  points_lte?: InputMaybe<Scalars['BigInt']['input']>;
  points_not?: InputMaybe<Scalars['BigInt']['input']>;
  points_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  registered?: InputMaybe<Scalars['Boolean']['input']>;
  registered_in?: InputMaybe<Array<Scalars['Boolean']['input']>>;
  registered_not?: InputMaybe<Scalars['Boolean']['input']>;
  registered_not_in?: InputMaybe<Array<Scalars['Boolean']['input']>>;
  totalBought?: InputMaybe<Scalars['Int']['input']>;
  totalBought_gt?: InputMaybe<Scalars['Int']['input']>;
  totalBought_gte?: InputMaybe<Scalars['Int']['input']>;
  totalBought_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  totalBought_lt?: InputMaybe<Scalars['Int']['input']>;
  totalBought_lte?: InputMaybe<Scalars['Int']['input']>;
  totalBought_not?: InputMaybe<Scalars['Int']['input']>;
  totalBought_not_in?: InputMaybe<Array<Scalars['Int']['input']>>;
  totalClaimed?: InputMaybe<Scalars['BigInt']['input']>;
  totalClaimed_gt?: InputMaybe<Scalars['BigInt']['input']>;
  totalClaimed_gte?: InputMaybe<Scalars['BigInt']['input']>;
  totalClaimed_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  totalClaimed_lt?: InputMaybe<Scalars['BigInt']['input']>;
  totalClaimed_lte?: InputMaybe<Scalars['BigInt']['input']>;
  totalClaimed_not?: InputMaybe<Scalars['BigInt']['input']>;
  totalClaimed_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  totalSpent?: InputMaybe<Scalars['BigInt']['input']>;
  totalSpent_gt?: InputMaybe<Scalars['BigInt']['input']>;
  totalSpent_gte?: InputMaybe<Scalars['BigInt']['input']>;
  totalSpent_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
  totalSpent_lt?: InputMaybe<Scalars['BigInt']['input']>;
  totalSpent_lte?: InputMaybe<Scalars['BigInt']['input']>;
  totalSpent_not?: InputMaybe<Scalars['BigInt']['input']>;
  totalSpent_not_in?: InputMaybe<Array<Scalars['BigInt']['input']>>;
};

export enum User_OrderBy {
  Id = 'id',
  Inviter = 'inviter',
  LastActive = 'lastActive',
  PixelCount = 'pixelCount',
  Points = 'points',
  Registered = 'registered',
  TotalBought = 'totalBought',
  TotalClaimed = 'totalClaimed',
  TotalSpent = 'totalSpent'
}

export type _Block_ = {
  __typename?: '_Block_';
  /** The hash of the block */
  hash?: Maybe<Scalars['Bytes']['output']>;
  /** The block number */
  number: Scalars['Int']['output'];
  /** Integer representation of the timestamp stored in blocks for the chain */
  timestamp?: Maybe<Scalars['Int']['output']>;
};

/** The type for the top-level _meta field */
export type _Meta_ = {
  __typename?: '_Meta_';
  /**
   * Information about a specific subgraph block. The hash of the block
   * will be null if the _meta field has a block constraint that asks for
   * a block number. It will be filled if the _meta field has no block constraint
   * and therefore asks for the latest  block
   *
   */
  block: _Block_;
  /** The deployment ID */
  deployment: Scalars['String']['output'];
  /** If `true`, the subgraph encountered indexing errors at some past block */
  hasIndexingErrors: Scalars['Boolean']['output'];
};

export enum _SubgraphErrorPolicy_ {
  /** Data will be returned even if the subgraph has indexing errors */
  Allow = 'allow',
  /** If the subgraph has indexing errors, data will be omitted. The default. */
  Deny = 'deny'
}

export type PixelsQueryVariables = Exact<{
  round: Scalars['BigInt']['input'];
  first?: InputMaybe<Scalars['Int']['input']>;
  skip?: InputMaybe<Scalars['Int']['input']>;
}>;


export type PixelsQuery = { __typename?: 'Query', pixels: Array<{ __typename?: 'Pixel', id: string, round: bigint, x: bigint, y: bigint, owner: string, colorR: number, colorG: number, colorB: number, price: bigint, buyCount: number, lastBoughtAt: bigint, lastTransactionHash: string }> };

export type UsersQueryVariables = Exact<{
  first?: InputMaybe<Scalars['Int']['input']>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<User_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
}>;


export type UsersQuery = { __typename?: 'Query', users: Array<{ __typename?: 'User', id: string, pixelCount: number, totalBought: number, totalSpent: bigint, totalClaimed: bigint, points: bigint, registered: boolean, inviter?: string | null, lastActive: bigint, fomoRewardTotal?: bigint | null, fomoRewardClaimed?: bigint | null, fomoRewardUnclaimed?: bigint | null, fomoPrincipalTotal?: bigint | null }> };

export type UserQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type UserQuery = { __typename?: 'Query', user?: { __typename?: 'User', id: string, pixelCount: number, totalBought: number, totalSpent: bigint, totalClaimed: bigint, points: bigint, registered: boolean, inviter?: string | null, lastActive: bigint, fomoRewardTotal?: bigint | null, fomoRewardClaimed?: bigint | null, fomoRewardUnclaimed?: bigint | null, fomoPrincipalTotal?: bigint | null } | null };

export type BoughtPixelsQueryVariables = Exact<{
  user?: InputMaybe<Scalars['Bytes']['input']>;
  round?: InputMaybe<Scalars['BigInt']['input']>;
  x?: InputMaybe<Scalars['BigInt']['input']>;
  y?: InputMaybe<Scalars['BigInt']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<BoughtPixel_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
}>;


export type BoughtPixelsQuery = { __typename?: 'Query', boughtPixels: Array<{ __typename?: 'BoughtPixel', id: string, user: string, round: bigint, x: bigint, y: bigint, colorR: number, colorG: number, colorB: number, price: bigint, blockNumber: bigint, blockTimestamp: bigint, transactionHash: string }> };

export type ContributorRewardClaimedsQueryVariables = Exact<{
  user: Scalars['Bytes']['input'];
  first?: InputMaybe<Scalars['Int']['input']>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<ContributorRewardClaimed_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
}>;


export type ContributorRewardClaimedsQuery = { __typename?: 'Query', contributorRewardClaimeds: Array<{ __typename?: 'ContributorRewardClaimed', id: string, user: string, totalReward: bigint, blockNumber: bigint, blockTimestamp: bigint, transactionHash: string }> };

export type FomoRewardClaimedsQueryVariables = Exact<{
  user: Scalars['Bytes']['input'];
  first?: InputMaybe<Scalars['Int']['input']>;
  skip?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<FomoRewardClaimed_OrderBy>;
  orderDirection?: InputMaybe<OrderDirection>;
}>;


export type FomoRewardClaimedsQuery = { __typename?: 'Query', fomoRewardClaimeds: Array<{ __typename?: 'FomoRewardClaimed', id: string, user: string, totalReward: bigint, blockNumber: bigint, blockTimestamp: bigint, transactionHash: string }> };

// --- Invitation Page Types ---

export interface InviteUserStat {
  id: string;
  totalInviterReward: string;
  updatedAt: string;
}

export interface ClaimedLog {
  amount: string;
  blockTimestamp: string;
  transactionHash: string;
}

export interface BatchPixelsBoughtLog {
  inviter: string;
  totalValue: string;
  totalInviterReward: string;
  blockTimestamp: string;
  transactionHash: string;
}

export interface InvitationPageQuery {
  inviteUserStat: InviteUserStat | null;
  claimedLogs: ClaimedLog[];
  batchPixelsBoughtLogs: BatchPixelsBoughtLog[];
}

export interface InvitationPageQueryVariables {
  user: string;
  first?: number;
  skip?: number;
}