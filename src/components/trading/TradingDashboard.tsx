import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  TradingPair, OrderBookState, CandleData, TimeFrame, 
  PublicTrade, UserOrder, WalletBalances, OrderSide, OrderType 
} from '../../types/trading';
import { 
  INITIAL_PAIRS, INITIAL_WALLET, INITIAL_ORDERS, 
  generateOrderBook, generateCandleHistory, generateInitialTrades 
} from '../../mockTradingEngine';
import { 
  playOrderFilledSound, playOrderSubmittedSound, 
  toggleTradingSound, isTradingSoundEnabled 
} from '../../utils/audio';

import TopHeader from './TopHeader';
import MarketTicker from './MarketTicker';
import TradingChart from './TradingChart';
import OrderBook from './OrderBook';
import TradeTerminal from './TradeTerminal';
import OrdersHistory from './OrdersHistory';
import QuickDepositModal from './QuickDepositModal';
import OrderConfirmModal from './OrderConfirmModal';

import { CheckCircle2, AlertCircle, Info, X, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface ToastItem {
  id: string;
  type: 'success' | 'info' | 'warning';
  title: string;
  message: string;
}

interface TradingDashboardProps {
  activeTab?: 'trading' | 'marketplace' | 'wallet' | 'vault';
  onNavigateTab?: (tab: 'trading' | 'marketplace' | 'wallet' | 'vault') => void;
}

export default function TradingDashboard({
  activeTab = 'trading',
  onNavigateTab
}: TradingDashboardProps) {
  // Pairs & Active Pair
  const [pairs, setPairs] = useState<TradingPair[]>(INITIAL_PAIRS);
  const [currentPair, setCurrentPair] = useState<TradingPair>(INITIAL_PAIRS[0]);
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('1M');

  // Market Data
  const [orderBook, setOrderBook] = useState<OrderBookState>(() => 
    generateOrderBook(INITIAL_PAIRS[0].lastPrice, INITIAL_PAIRS[0].priceDecimals)
  );
  const [candleData, setCandleData] = useState<CandleData[]>(() => 
    generateCandleHistory(INITIAL_PAIRS[0].lastPrice, 60, '1M')
  );
  const [recentTrades, setRecentTrades] = useState<PublicTrade[]>(() => 
    generateInitialTrades(INITIAL_PAIRS[0].lastPrice, INITIAL_PAIRS[0].priceDecimals)
  );

  // User Balances & Orders (Loaded from localStorage if exists)
  const [walletBalances, setWalletBalances] = useState<WalletBalances>(() => {
    try {
      const saved = localStorage.getItem('harmony_wallet_balances');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return INITIAL_WALLET;
  });

  const [userOrders, setUserOrders] = useState<UserOrder[]>(() => {
    try {
      const saved = localStorage.getItem('harmony_user_orders');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return INITIAL_ORDERS;
  });

  // UI States
  const [wsConnected, setWsConnected] = useState<boolean>(true);
  const [pingMs, setPingMs] = useState<number>(18);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [selectedPriceFromBook, setSelectedPriceFromBook] = useState<number | undefined>(undefined);
  const [orderConfirmation, setOrderConfirmation] = useState<UserOrder | null>(null);
  const [depositModalOpen, setDepositModalOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Refs for tracking mutable state in setInterval
  const currentPairRef = useRef(currentPair);
  currentPairRef.current = currentPair;

  const orderBookRef = useRef(orderBook);
  orderBookRef.current = orderBook;

  const candleDataRef = useRef(candleData);
  candleDataRef.current = candleData;

  const userOrdersRef = useRef(userOrders);
  userOrdersRef.current = userOrders;

  const walletBalancesRef = useRef(walletBalances);
  walletBalancesRef.current = walletBalances;

  // Persist wallet & orders to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('harmony_wallet_balances', JSON.stringify(walletBalances));
    } catch (_) {}
  }, [walletBalances]);

  useEffect(() => {
    try {
      localStorage.setItem('harmony_user_orders', JSON.stringify(userOrders));
    } catch (_) {}
  }, [userOrders]);

  // Handle Pair Switching
  const handleSelectPair = (pair: TradingPair) => {
    setCurrentPair(pair);
    setSelectedPriceFromBook(undefined);
    setOrderBook(generateOrderBook(pair.lastPrice, pair.priceDecimals));
    setCandleData(generateCandleHistory(pair.lastPrice, 60, timeFrame));
    setRecentTrades(generateInitialTrades(pair.lastPrice, pair.priceDecimals));
    addToast({
      type: 'info',
      title: 'Market Switched',
      message: `Active pair is now ${pair.symbol} at $${pair.lastPrice.toLocaleString()}`
    });
  };

  // Handle Timeframe Switching
  const handleChangeTimeFrame = (tf: TimeFrame) => {
    setTimeFrame(tf);
    setCandleData(generateCandleHistory(currentPair.lastPrice, 60, tf));
  };

  // Sound Toggle
  const handleToggleSound = () => {
    const next = toggleTradingSound();
    setSoundEnabled(next);
  };

  // Toast Helper
  const addToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newToast: ToastItem = { ...toast, id };
    setToasts(prev => [...prev.slice(-3), newToast]);

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // REAL-TIME WEBSOCKET MOCK ENGINE (Interval timer)
  useEffect(() => {
    if (!wsConnected) return;

    const interval = setInterval(() => {
      const active = currentPairRef.current;
      const decimals = active.priceDecimals;

      // 1. Calculate micro price shift
      const volatility = active.lastPrice * 0.0007;
      const delta = (Math.random() - 0.495) * volatility;
      const newPriceRaw = Math.max(active.lastPrice * 0.5, active.lastPrice + delta);
      const newPrice = Number(newPriceRaw.toFixed(decimals));

      // Calculate price change stats
      const change24h = Number((newPrice - active.prevPrice).toFixed(decimals));
      const change24hPercent = Number(((change24h / active.prevPrice) * 100).toFixed(2));
      const high24h = Math.max(active.high24h, newPrice);
      const low24h = Math.min(active.low24h, newPrice);
      const volumeDelta = active.lastPrice < 1 ? Math.floor(Math.random() * 850 + 100) : Number((Math.random() * 0.08).toFixed(4));
      const volume24h = active.volume24h + volumeDelta;
      const turnover24h = active.turnover24h + (volumeDelta * newPrice);

      const updatedActivePair: TradingPair = {
        ...active,
        lastPrice: newPrice,
        change24h,
        change24hPercent,
        high24h,
        low24h,
        volume24h,
        turnover24h
      };

      setCurrentPair(updatedActivePair);

      // Randomly update other pairs too
      setPairs(prevPairs => prevPairs.map(p => {
        if (p.symbol === updatedActivePair.symbol) return updatedActivePair;
        if (Math.random() > 0.6) {
          const pVol = p.lastPrice * 0.0004;
          const pDelta = (Math.random() - 0.5) * pVol;
          const pPrice = Number(Math.max(p.lastPrice * 0.5, p.lastPrice + pDelta).toFixed(p.priceDecimals));
          return {
            ...p,
            lastPrice: pPrice,
            change24h: Number((pPrice - p.prevPrice).toFixed(p.priceDecimals)),
            change24hPercent: Number((((pPrice - p.prevPrice) / p.prevPrice) * 100).toFixed(2))
          };
        }
        return p;
      }));

      // 2. Update Order Book with real-time flickering & depth
      setOrderBook(prevBook => {
        const step = Math.pow(10, -decimals) * (decimals > 2 ? 10 : 2);
        const asks = prevBook.asks.map((a, i) => {
          const price = Number((newPrice + (i + 1) * step).toFixed(decimals));
          const flicker = Math.random() > 0.75;
          const amtDelta = flicker ? (Math.random() - 0.5) * (a.amount * 0.15) : 0;
          const amount = Math.max(0.001, Number((a.amount + amtDelta).toFixed(active.amountDecimals)));
          return {
            ...a,
            price,
            amount,
            flash: flicker ? ('down' as const) : undefined
          };
        });

        const bids = prevBook.bids.map((b, i) => {
          const price = Number((newPrice - (i + 1) * step).toFixed(decimals));
          const flicker = Math.random() > 0.75;
          const amtDelta = flicker ? (Math.random() - 0.5) * (b.amount * 0.15) : 0;
          const amount = Math.max(0.001, Number((b.amount + amtDelta).toFixed(active.amountDecimals)));
          return {
            ...b,
            price: Math.max(0.00001, price),
            amount,
            flash: flicker ? ('up' as const) : undefined
          };
        });

        // Recalculate totals
        let askTotal = 0;
        asks.forEach(a => { askTotal += a.amount; a.total = askTotal; });
        asks.forEach(a => { a.depthPercent = Math.min(100, Math.round((a.total / (askTotal || 1)) * 100)); });

        let bidTotal = 0;
        bids.forEach(b => { bidTotal += b.amount; b.total = bidTotal; });
        bids.forEach(b => { b.depthPercent = Math.min(100, Math.round((b.total / (bidTotal || 1)) * 100)); });

        const bestAsk = asks[0]?.price || newPrice;
        const bestBid = bids[0]?.price || newPrice;
        const spread = Number((bestAsk - bestBid).toFixed(decimals));
        const spreadPercent = Number(((spread / newPrice) * 100).toFixed(3));

        return { asks, bids, spread, spreadPercent };
      });

      // 3. Update active Candlestick
      setCandleData(prevCandles => {
        if (!prevCandles.length) return prevCandles;
        const lastCandle = { ...prevCandles[prevCandles.length - 1] };
        
        lastCandle.close = newPrice;
        lastCandle.high = Math.max(lastCandle.high, newPrice);
        lastCandle.low = Math.min(lastCandle.low, newPrice);
        lastCandle.volume += Math.floor(Math.random() * 250 + 20);
        lastCandle.color = lastCandle.close >= lastCandle.open ? '#0ECB81' : '#F6465D';

        const updated = [...prevCandles.slice(0, -1), lastCandle];
        
        // Recalculate MA for latest candle
        if (updated.length >= 7) {
          const slice7 = updated.slice(-7);
          lastCandle.ma7 = Number((slice7.reduce((acc, c) => acc + c.close, 0) / 7).toFixed(decimals));
        }
        if (updated.length >= 25) {
          const slice25 = updated.slice(-25);
          lastCandle.ma25 = Number((slice25.reduce((acc, c) => acc + c.close, 0) / 25).toFixed(decimals));
        }

        return updated;
      });

      // 4. Stream Public Trades (55% probability)
      if (Math.random() > 0.45) {
        const isBuy = delta >= 0;
        const tradeAmount = Number((decimals <= 2 ? 0.01 + Math.random() * 0.4 : 150 + Math.random() * 3200).toFixed(active.amountDecimals));
        const newTrade: PublicTrade = {
          id: `trade-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          price: newPrice,
          amount: tradeAmount,
          time: new Date().toTimeString().slice(0, 8),
          side: isBuy ? 'buy' : 'sell'
        };

        setRecentTrades(prev => [newTrade, ...prev.slice(0, 35)]);
      }

      // 5. Match & Auto-Fill Open Limit Orders
      const currentOrders = userOrdersRef.current;
      const currentBalances = walletBalancesRef.current;
      let balanceNeedsUpdate = false;
      const nextBalances = { ...currentBalances };

      const updatedOrders = currentOrders.map(order => {
        if (order.status !== 'open' || order.pair !== active.symbol) return order;

        let shouldFill = false;
        if (order.side === 'buy' && newPrice <= order.price) {
          shouldFill = true;
        } else if (order.side === 'sell' && newPrice >= order.price) {
          shouldFill = true;
        }

        if (shouldFill) {
          balanceNeedsUpdate = true;
          const quoteSymbol = active.quoteAsset;
          const baseSymbol = active.baseAsset;

          if (order.side === 'buy') {
            // Unlock locked quote (USDT) and credit bought base
            if (nextBalances[quoteSymbol]) {
              nextBalances[quoteSymbol] = {
                ...nextBalances[quoteSymbol],
                locked: Math.max(0, nextBalances[quoteSymbol].locked - order.total)
              };
            }
            if (nextBalances[baseSymbol]) {
              nextBalances[baseSymbol] = {
                ...nextBalances[baseSymbol],
                available: nextBalances[baseSymbol].available + order.amount
              };
            }
          } else {
            // Unlock locked base and credit quote (USDT)
            if (nextBalances[baseSymbol]) {
              nextBalances[baseSymbol] = {
                ...nextBalances[baseSymbol],
                locked: Math.max(0, nextBalances[baseSymbol].locked - order.amount)
              };
            }
            if (nextBalances[quoteSymbol]) {
              nextBalances[quoteSymbol] = {
                ...nextBalances[quoteSymbol],
                available: nextBalances[quoteSymbol].available + (order.total - order.fee)
              };
            }
          }

          playOrderFilledSound();
          addToast({
            type: 'success',
            title: `Limit Order Filled: ${order.side.toUpperCase()} ${order.amount} ${order.pair}`,
            message: `Executed at $${newPrice < 1 ? newPrice.toFixed(5) : newPrice.toLocaleString()} for $${order.total.toFixed(2)} USDT`
          });

          return {
            ...order,
            status: 'filled' as const,
            executedAmount: order.amount
          };
        }

        return order;
      });

      if (balanceNeedsUpdate) {
        setWalletBalances(nextBalances);
        setUserOrders(updatedOrders);
      }

      // Ping jitter
      setPingMs(Math.floor(14 + Math.random() * 12));
    }, 750);

    return () => clearInterval(interval);
  }, [wsConnected, addToast]);

  // Order Placement Action
  const handlePlaceOrder = (orderData: {
    pair: string;
    side: OrderSide;
    type: OrderType;
    price: number;
    amount: number;
    total: number;
  }) => {
    const quoteSymbol = currentPair.quoteAsset;
    const baseSymbol = currentPair.baseAsset;
    const fee = Number((orderData.total * 0.00075).toFixed(4));
    const newOrderId = `ORD-${Date.now().toString().slice(-5)}`;

    // If Market Order or Crossing Limit: Instant Execution
    const isMarket = orderData.type === 'market';
    const isCrossingLimit = (
      orderData.type === 'limit' && 
      ((orderData.side === 'buy' && orderData.price >= currentPair.lastPrice) ||
       (orderData.side === 'sell' && orderData.price <= currentPair.lastPrice))
    );

    const willFillImmediately = isMarket || isCrossingLimit;

    if (willFillImmediately) {
      // Immediate Execution
      const newOrder: UserOrder = {
        id: newOrderId,
        pair: orderData.pair,
        side: orderData.side,
        type: orderData.type,
        price: orderData.price,
        amount: orderData.amount,
        executedAmount: orderData.amount,
        status: 'filled',
        timestamp: Date.now(),
        fee,
        total: orderData.total
      };

      // Update Balances
      setWalletBalances(prev => {
        const next = { ...prev };
        if (orderData.side === 'buy') {
          // Deduct USDT, credit Base
          const totalCost = orderData.total + fee;
          if (next[quoteSymbol]) {
            next[quoteSymbol] = {
              ...next[quoteSymbol],
              available: Math.max(0, next[quoteSymbol].available - totalCost)
            };
          }
          if (next[baseSymbol]) {
            next[baseSymbol] = {
              ...next[baseSymbol],
              available: next[baseSymbol].available + orderData.amount
            };
          }
        } else {
          // Deduct Base, credit USDT
          const netProceeds = orderData.total - fee;
          if (next[baseSymbol]) {
            next[baseSymbol] = {
              ...next[baseSymbol],
              available: Math.max(0, next[baseSymbol].available - orderData.amount)
            };
          }
          if (next[quoteSymbol]) {
            next[quoteSymbol] = {
              ...next[quoteSymbol],
              available: next[quoteSymbol].available + netProceeds
            };
          }
        }
        return next;
      });

      setUserOrders(prev => [newOrder, ...prev]);
      playOrderFilledSound();
      setOrderConfirmation(newOrder);

      addToast({
        type: 'success',
        title: `Order Filled: ${orderData.side.toUpperCase()} ${orderData.amount} ${orderData.pair}`,
        message: `Matched at $${orderData.price < 1 ? orderData.price.toFixed(5) : orderData.price.toLocaleString()} for $${orderData.total.toFixed(2)} USDT`
      });
    } else {
      // Limit Order on Book (Locks balance)
      const newOrder: UserOrder = {
        id: newOrderId,
        pair: orderData.pair,
        side: orderData.side,
        type: 'limit',
        price: orderData.price,
        amount: orderData.amount,
        executedAmount: 0,
        status: 'open',
        timestamp: Date.now(),
        fee,
        total: orderData.total
      };

      setWalletBalances(prev => {
        const next = { ...prev };
        if (orderData.side === 'buy') {
          if (next[quoteSymbol]) {
            next[quoteSymbol] = {
              ...next[quoteSymbol],
              available: Math.max(0, next[quoteSymbol].available - orderData.total),
              locked: next[quoteSymbol].locked + orderData.total
            };
          }
        } else {
          if (next[baseSymbol]) {
            next[baseSymbol] = {
              ...next[baseSymbol],
              available: Math.max(0, next[baseSymbol].available - orderData.amount),
              locked: next[baseSymbol].locked + orderData.amount
            };
          }
        }
        return next;
      });

      setUserOrders(prev => [newOrder, ...prev]);
      playOrderSubmittedSound();
      setOrderConfirmation(newOrder);

      addToast({
        type: 'info',
        title: `Limit Order Placed: ${orderData.side.toUpperCase()} ${orderData.amount} ${orderData.pair}`,
        message: `Waiting on order book at $${orderData.price < 1 ? orderData.price.toFixed(5) : orderData.price.toLocaleString()}`
      });
    }
  };

  // Cancel Order Action
  const handleCancelOrder = (orderId: string) => {
    const target = userOrders.find(o => o.id === orderId);
    if (!target || target.status !== 'open') return;

    const baseSymbol = currentPair.baseAsset;
    const quoteSymbol = currentPair.quoteAsset;

    // Return locked funds to available
    setWalletBalances(prev => {
      const next = { ...prev };
      if (target.side === 'buy') {
        if (next[quoteSymbol]) {
          next[quoteSymbol] = {
            ...next[quoteSymbol],
            available: next[quoteSymbol].available + target.total,
            locked: Math.max(0, next[quoteSymbol].locked - target.total)
          };
        }
      } else {
        if (next[baseSymbol]) {
          next[baseSymbol] = {
            ...next[baseSymbol],
            available: next[baseSymbol].available + target.amount,
            locked: Math.max(0, next[baseSymbol].locked - target.amount)
          };
        }
      }
      return next;
    });

    setUserOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' as const } : o));

    addToast({
      type: 'warning',
      title: 'Order Cancelled',
      message: `Limit order ${orderId} has been removed and funds unlocked.`
    });
  };

  // Cancel All Orders Action
  const handleCancelAllOrders = () => {
    const openList = userOrders.filter(o => o.status === 'open');
    if (!openList.length) return;

    setWalletBalances(prev => {
      const next = { ...prev };
      openList.forEach(target => {
        const quoteSymbol = 'USDT';
        const baseSymbol = target.pair.split('/')[0];
        if (target.side === 'buy') {
          if (next[quoteSymbol]) {
            next[quoteSymbol] = {
              ...next[quoteSymbol],
              available: next[quoteSymbol].available + target.total,
              locked: Math.max(0, next[quoteSymbol].locked - target.total)
            };
          }
        } else {
          if (next[baseSymbol]) {
            next[baseSymbol] = {
              ...next[baseSymbol],
              available: next[baseSymbol].available + target.amount,
              locked: Math.max(0, next[baseSymbol].locked - target.amount)
            };
          }
        }
      });
      return next;
    });

    setUserOrders(prev => prev.map(o => o.status === 'open' ? { ...o, status: 'cancelled' as const } : o));

    addToast({
      type: 'warning',
      title: 'All Orders Cancelled',
      message: `Cancelled ${openList.length} open orders and unlocked capital.`
    });
  };

  // Handle Deposit Success
  const handleDepositSuccess = (amountUsdt: number, method: string) => {
    setWalletBalances(prev => ({
      ...prev,
      USDT: {
        ...prev.USDT,
        available: prev.USDT.available + amountUsdt
      }
    }));

    playOrderFilledSound();

    addToast({
      type: 'success',
      title: `Deposit Credited: +$${amountUsdt.toLocaleString()} USDT`,
      message: `Successfully deposited via ${method}. Funds ready for trading.`
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0E11] text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* 1. TOP NAVIGATION HEADER */}
      <TopHeader
        currentPair={currentPair}
        pairs={pairs}
        onSelectPair={handleSelectPair}
        walletBalances={walletBalances}
        wsConnected={wsConnected}
        pingMs={pingMs}
        onToggleWs={() => setWsConnected(!wsConnected)}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenDeposit={() => setDepositModalOpen(true)}
        activeTab={activeTab}
        onNavigateTab={onNavigateTab}
      />

      {/* 2. MARKET 24H TICKER STRIP */}
      <MarketTicker
        currentPair={currentPair}
        pairs={pairs}
        onSelectPair={handleSelectPair}
      />

      {/* 3. MAIN TRADING TERMINAL GRID LAYOUT */}
      <main className="flex-1 p-2 sm:p-3 lg:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 max-w-[1920px] mx-auto w-full">
        {/* LEFT / CENTER COLUMN: Chart & Orders History (7 cols on desktop, 8 on xl) */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col space-y-3">
          {/* INTERACTIVE CANDLESTICK / LINE / DEPTH CHART */}
          <div className="h-[460px] sm:h-[500px]">
            <TradingChart
              currentPair={currentPair}
              candleData={candleData}
              timeFrame={timeFrame}
              onChangeTimeFrame={handleChangeTimeFrame}
              orderBook={orderBook}
            />
          </div>

          {/* OPEN ORDERS & TRADE HISTORY TABS */}
          <div className="flex-1">
            <OrdersHistory
              orders={userOrders}
              walletBalances={walletBalances}
              onCancelOrder={handleCancelOrder}
              onCancelAllOrders={handleCancelAllOrders}
            />
          </div>
        </div>

        {/* RIGHT COLUMN: Order Book & Execution Terminal (5 cols on desktop, 4 on xl) */}
        <div className="lg:col-span-5 xl:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          {/* LIVE ORDER BOOK */}
          <div className="h-[420px] sm:h-[460px] lg:h-[480px]">
            <OrderBook
              currentPair={currentPair}
              orderBook={orderBook}
              recentTrades={recentTrades}
              onSelectPrice={(price) => setSelectedPriceFromBook(price)}
            />
          </div>

          {/* TRADE EXECUTION TERMINAL */}
          <div>
            <TradeTerminal
              currentPair={currentPair}
              walletBalances={walletBalances}
              selectedPriceFromBook={selectedPriceFromBook}
              onPlaceOrder={handlePlaceOrder}
              onOpenDeposit={() => setDepositModalOpen(true)}
            />
          </div>
        </div>
      </main>

      {/* 4. QUICK DEPOSIT MODAL (GOOGLE PAY / PAYPAL / CRYPTO) */}
      <QuickDepositModal
        isOpen={depositModalOpen}
        onClose={() => setDepositModalOpen(false)}
        onDepositSuccess={handleDepositSuccess}
      />

      {/* 5. ORDER CONFIRMATION MODAL */}
      <OrderConfirmModal
        order={orderConfirmation}
        onClose={() => setOrderConfirmation(null)}
      />

      {/* 6. FLOATING TOAST NOTIFICATIONS */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 pointer-events-none max-w-sm w-full px-2">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
              className={`p-3 rounded-2xl border shadow-2xl backdrop-blur-md pointer-events-auto flex items-start space-x-3 text-xs ${
                t.type === 'success'
                  ? 'bg-[#0E1B15]/95 border-emerald-500/40 text-emerald-300'
                  : t.type === 'warning'
                  ? 'bg-[#231714]/95 border-amber-500/40 text-amber-300'
                  : 'bg-[#131924]/95 border-cyan-500/40 text-cyan-300'
              }`}
            >
              {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />}
              {t.type === 'warning' && <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />}
              {t.type === 'info' && <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />}

              <div className="flex-1 pr-1 font-mono">
                <div className="font-bold text-white font-sans text-xs">{t.title}</div>
                <div className="text-[11px] opacity-90 leading-relaxed mt-0.5">{t.message}</div>
              </div>

              <button
                onClick={() => removeToast(t.id)}
                className="text-slate-400 hover:text-white p-0.5 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
