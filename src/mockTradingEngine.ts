import { 
  TradingPair, OrderBookEntry, OrderBookState, PublicTrade, 
  CandleData, TimeFrame, WalletBalances, UserOrder 
} from './types/trading';

export const INITIAL_PAIRS: TradingPair[] = [
  {
    symbol: 'ONE/USDT',
    baseAsset: 'ONE',
    quoteAsset: 'USDT',
    lastPrice: 0.01948,
    prevPrice: 0.01824,
    change24h: 0.00124,
    change24hPercent: 6.80,
    high24h: 0.02015,
    low24h: 0.01790,
    volume24h: 84250120,
    turnover24h: 1612400.5,
    priceDecimals: 5,
    amountDecimals: 1,
    minAmount: 10
  },
  {
    symbol: 'BTC/USDT',
    baseAsset: 'BTC',
    quoteAsset: 'USDT',
    lastPrice: 64285.50,
    prevPrice: 62750.00,
    change24h: 1535.50,
    change24hPercent: 2.45,
    high24h: 65120.00,
    low24h: 62450.00,
    volume24h: 2154.82,
    turnover24h: 137840120,
    priceDecimals: 2,
    amountDecimals: 5,
    minAmount: 0.0001
  },
  {
    symbol: 'ETH/USDT',
    baseAsset: 'ETH',
    quoteAsset: 'USDT',
    lastPrice: 3452.80,
    prevPrice: 3482.00,
    change24h: -29.20,
    change24hPercent: -0.84,
    high24h: 3510.00,
    low24h: 3410.50,
    volume24h: 18450.45,
    turnover24h: 63850120,
    priceDecimals: 2,
    amountDecimals: 4,
    minAmount: 0.001
  },
  {
    symbol: 'SOL/USDT',
    baseAsset: 'SOL',
    quoteAsset: 'USDT',
    lastPrice: 154.25,
    prevPrice: 146.70,
    change24h: 7.55,
    change24hPercent: 5.15,
    high24h: 158.40,
    low24h: 145.20,
    volume24h: 92450.10,
    turnover24h: 14120300,
    priceDecimals: 2,
    amountDecimals: 2,
    minAmount: 0.05
  },
  {
    symbol: 'HMX/USDT',
    baseAsset: 'HMX',
    quoteAsset: 'USDT',
    lastPrice: 0.4850,
    prevPrice: 0.4315,
    change24h: 0.0535,
    change24hPercent: 12.40,
    high24h: 0.5120,
    low24h: 0.4280,
    volume24h: 3840100,
    turnover24h: 1845200,
    priceDecimals: 4,
    amountDecimals: 2,
    minAmount: 1
  }
];

export const INITIAL_WALLET: WalletBalances = {
  USDT: { symbol: 'USDT', name: 'Tether USD', available: 25480.00, locked: 0, priceUsd: 1.00 },
  ONE: { symbol: 'ONE', name: 'Harmony', available: 120500, locked: 0, priceUsd: 0.01948 },
  BTC: { symbol: 'BTC', name: 'Bitcoin', available: 0.65, locked: 0, priceUsd: 64285.50 },
  ETH: { symbol: 'ETH', name: 'Ethereum', available: 4.80, locked: 0, priceUsd: 3452.80 },
  SOL: { symbol: 'SOL', name: 'Solana', available: 35.00, locked: 0, priceUsd: 154.25 },
  HMX: { symbol: 'HMX', name: 'Harmony Exchange', available: 8500, locked: 0, priceUsd: 0.4850 }
};

/**
 * Generate simulated initial Order Book around a midPrice
 */
export function generateOrderBook(midPrice: number, precision: number, depth: number = 14): OrderBookState {
  const tickSize = Math.pow(10, -precision);
  const step = tickSize * (precision > 2 ? 10 : 2);

  const asks: OrderBookEntry[] = [];
  const bids: OrderBookEntry[] = [];

  let askTotal = 0;
  for (let i = 1; i <= depth; i++) {
    const price = Number((midPrice + i * step).toFixed(precision));
    const multiplier = precision <= 2 ? 0.05 + Math.random() * 0.4 : 1000 + Math.random() * 8000;
    const amount = Number(multiplier.toFixed(precision <= 2 ? 4 : 1));
    askTotal += amount;
    asks.push({
      price,
      amount,
      total: askTotal,
      depthPercent: 0
    });
  }

  // Compute ask depth percentage relative to total
  const maxAskTotal = askTotal || 1;
  asks.forEach(a => {
    a.depthPercent = Math.min(100, Math.round((a.total / maxAskTotal) * 100));
  });

  let bidTotal = 0;
  for (let i = 1; i <= depth; i++) {
    const price = Number((midPrice - i * step).toFixed(precision));
    if (price <= 0) continue;
    const multiplier = precision <= 2 ? 0.05 + Math.random() * 0.4 : 1000 + Math.random() * 8000;
    const amount = Number(multiplier.toFixed(precision <= 2 ? 4 : 1));
    bidTotal += amount;
    bids.push({
      price,
      amount,
      total: bidTotal,
      depthPercent: 0
    });
  }

  const maxBidTotal = bidTotal || 1;
  bids.forEach(b => {
    b.depthPercent = Math.min(100, Math.round((b.total / maxBidTotal) * 100));
  });

  const bestAsk = asks[0]?.price || midPrice;
  const bestBid = bids[0]?.price || midPrice;
  const spread = Number((bestAsk - bestBid).toFixed(precision));
  const spreadPercent = Number(((spread / midPrice) * 100).toFixed(3));

  return {
    asks,
    bids,
    spread,
    spreadPercent
  };
}

/**
 * Generate synthetic historical Candlestick bars
 */
export function generateCandleHistory(basePrice: number, count: number = 60, timeFrame: TimeFrame = '1M'): CandleData[] {
  const candles: CandleData[] = [];
  let currentClose = basePrice * 0.95;
  const now = Date.now();

  let stepMinutes = 1;
  if (timeFrame === '5M') stepMinutes = 5;
  if (timeFrame === '15M') stepMinutes = 15;
  if (timeFrame === '1H') stepMinutes = 60;
  if (timeFrame === '4H') stepMinutes = 240;
  if (timeFrame === '1D') stepMinutes = 1440;

  const stepMs = stepMinutes * 60 * 1000;

  for (let i = count; i >= 0; i--) {
    const timestamp = now - i * stepMs;
    const dateObj = new Date(timestamp);
    
    // Formatting time based on timeframe
    let timeStr = '';
    if (timeFrame === '1D') {
      timeStr = `${dateObj.getMonth() + 1}/${dateObj.getDate()}`;
    } else {
      timeStr = dateObj.toTimeString().slice(0, 5);
    }

    const volatility = basePrice * 0.008;
    const change = (Math.random() - 0.48) * volatility;
    const open = currentClose;
    const close = Math.max(open * 0.5, open + change);
    const high = Math.max(open, close) + Math.random() * (volatility * 0.6);
    const low = Math.min(open, close) - Math.random() * (volatility * 0.6);
    const volume = Math.floor(Math.random() * 85000 + 15000);

    candles.push({
      time: timeStr,
      timestamp,
      open: Number(open.toFixed(basePrice < 1 ? 5 : 2)),
      high: Number(high.toFixed(basePrice < 1 ? 5 : 2)),
      low: Number(low.toFixed(basePrice < 1 ? 5 : 2)),
      close: Number(close.toFixed(basePrice < 1 ? 5 : 2)),
      volume,
      color: close >= open ? '#0ECB81' : '#F6465D'
    });

    currentClose = close;
  }

  // Calculate simple moving averages (MA7 and MA25)
  for (let i = 0; i < candles.length; i++) {
    if (i >= 6) {
      const slice7 = candles.slice(i - 6, i + 1);
      const sum7 = slice7.reduce((acc, c) => acc + c.close, 0);
      candles[i].ma7 = Number((sum7 / 7).toFixed(basePrice < 1 ? 5 : 2));
    }
    if (i >= 24) {
      const slice25 = candles.slice(i - 24, i + 1);
      const sum25 = slice25.reduce((acc, c) => acc + c.close, 0);
      candles[i].ma25 = Number((sum25 / 25).toFixed(basePrice < 1 ? 5 : 2));
    }
  }

  return candles;
}

/**
 * Generate initial recent market trades
 */
export function generateInitialTrades(midPrice: number, precision: number, count: number = 25): PublicTrade[] {
  const trades: PublicTrade[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const isBuy = Math.random() > 0.48;
    const offset = (Math.random() - 0.5) * (midPrice * 0.002);
    const price = Number((midPrice + offset).toFixed(precision));
    const amount = Number((precision <= 2 ? 0.01 + Math.random() * 0.5 : 200 + Math.random() * 4500).toFixed(precision <= 2 ? 4 : 1));
    const time = new Date(now - i * (1200 + Math.random() * 2500)).toTimeString().slice(0, 8);

    trades.push({
      id: `trade-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 5)}`,
      price,
      amount,
      time,
      side: isBuy ? 'buy' : 'sell'
    });
  }

  return trades;
}

export const INITIAL_ORDERS: UserOrder[] = [
  {
    id: 'ORD-98421',
    pair: 'ONE/USDT',
    side: 'buy',
    type: 'limit',
    price: 0.01820,
    amount: 15000,
    executedAmount: 0,
    status: 'open',
    timestamp: Date.now() - 3600000 * 2,
    fee: 0.136,
    total: 273.00
  },
  {
    id: 'ORD-98420',
    pair: 'ONE/USDT',
    side: 'sell',
    type: 'limit',
    price: 0.02100,
    amount: 25000,
    executedAmount: 0,
    status: 'open',
    timestamp: Date.now() - 3600000 * 5,
    fee: 0.262,
    total: 525.00
  },
  {
    id: 'ORD-98399',
    pair: 'BTC/USDT',
    side: 'buy',
    type: 'limit',
    price: 63800.00,
    amount: 0.05,
    executedAmount: 0.05,
    status: 'filled',
    timestamp: Date.now() - 3600000 * 12,
    fee: 1.59,
    total: 3190.00
  },
  {
    id: 'ORD-98350',
    pair: 'HMX/USDT',
    side: 'buy',
    type: 'market',
    price: 0.4420,
    amount: 2500,
    executedAmount: 2500,
    status: 'filled',
    timestamp: Date.now() - 3600000 * 24,
    fee: 0.55,
    total: 1105.00
  }
];
