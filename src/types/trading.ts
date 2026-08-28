export type OrderSide = 'buy' | 'sell';
export type OrderType = 'limit' | 'market';
export type OrderStatus = 'open' | 'filled' | 'cancelled';
export type TimeFrame = '1M' | '5M' | '15M' | '1H' | '4H' | '1D';

export interface TradingPair {
  symbol: string; // e.g. "ONE/USDT"
  baseAsset: string; // "ONE"
  quoteAsset: string; // "USDT"
  lastPrice: number;
  prevPrice: number;
  change24h: number;
  change24hPercent: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  turnover24h: number;
  priceDecimals: number;
  amountDecimals: number;
  minAmount: number;
}

export interface OrderBookEntry {
  price: number;
  amount: number;
  total: number;
  depthPercent: number;
  flash?: 'up' | 'down' | null;
}

export interface OrderBookState {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  spread: number;
  spreadPercent: number;
}

export interface PublicTrade {
  id: string;
  price: number;
  amount: number;
  time: string;
  side: OrderSide;
}

export interface CandleData {
  time: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ma7?: number;
  ma25?: number;
  color?: string;
}

export interface UserOrder {
  id: string;
  pair: string;
  side: OrderSide;
  type: OrderType;
  price: number;
  amount: number;
  executedAmount: number;
  status: OrderStatus;
  timestamp: number;
  fee: number;
  total: number;
}

export interface WalletAsset {
  symbol: string;
  name: string;
  available: number;
  locked: number;
  priceUsd: number;
  icon?: string;
}

export type WalletBalances = Record<string, WalletAsset>;

export interface ExecutionNotification {
  id: string;
  type: 'success' | 'info' | 'error';
  title: string;
  message: string;
  timestamp: number;
  order?: Partial<UserOrder>;
}
