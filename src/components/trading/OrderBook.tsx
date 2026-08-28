import React, { useState } from 'react';
import { 
  ArrowUp, ArrowDown, ArrowUpRight, ArrowDownRight, 
  Layers, History, Clock, Filter 
} from 'lucide-react';
import { 
  OrderBookState, OrderBookEntry, PublicTrade, 
  TradingPair 
} from '../../types/trading';

interface OrderBookProps {
  currentPair: TradingPair;
  orderBook: OrderBookState;
  recentTrades: PublicTrade[];
  onSelectPrice: (price: number) => void;
  onSelectAmount?: (amount: number) => void;
}

type OrderBookView = 'both' | 'bids' | 'asks';
type Tab = 'book' | 'trades';

export default function OrderBook({
  currentPair,
  orderBook,
  recentTrades,
  onSelectPrice,
  onSelectAmount
}: OrderBookProps) {
  const [activeTab, setActiveTab] = useState<Tab>('book');
  const [viewMode, setViewMode] = useState<OrderBookView>('both');
  const [groupPrecision, setGroupPrecision] = useState<number>(currentPair.priceDecimals);

  const formatPrice = (price: number) => {
    if (price < 1) return price.toFixed(currentPair.priceDecimals);
    return price.toLocaleString('en-US', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: currentPair.priceDecimals 
    });
  };

  const formatAmount = (amt: number) => {
    if (amt >= 1000) return amt.toLocaleString('en-US', { maximumFractionDigits: 1 });
    return amt.toFixed(currentPair.amountDecimals);
  };

  // Visible ask and bid slices based on view mode
  const displayedAsks = viewMode === 'bids' ? [] : (
    viewMode === 'both' ? orderBook.asks.slice(0, 11).reverse() : orderBook.asks.slice(0, 20).reverse()
  );

  const displayedBids = viewMode === 'asks' ? [] : (
    viewMode === 'both' ? orderBook.bids.slice(0, 11) : orderBook.bids.slice(0, 20)
  );

  return (
    <div className="bg-[#12161C] border border-[#1E2329] rounded-2xl flex flex-col overflow-hidden h-full select-none text-xs">
      {/* Top Header with Tab Switcher and View Mode Icons */}
      <div className="p-2.5 border-b border-[#1E2329] bg-[#0B0E11] flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            id="tab-orderbook-view"
            type="button"
            onClick={() => setActiveTab('book')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'book'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Order Book
          </button>
          <button
            id="tab-trades-view"
            type="button"
            onClick={() => setActiveTab('trades')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center space-x-1 ${
              activeTab === 'trades'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Market Trades</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </div>

        {/* View Mode icons for Order Book */}
        {activeTab === 'book' && (
          <div className="flex items-center space-x-1 bg-[#181A20] p-0.5 rounded-lg border border-[#2B313A]/60">
            {/* Both mode */}
            <button
              type="button"
              onClick={() => setViewMode('both')}
              title="Default (Both Bids & Asks)"
              className={`p-1 rounded transition-colors ${
                viewMode === 'both' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className="w-3.5 h-3 flex flex-col justify-between">
                <div className="h-1 bg-[#F6465D] rounded-xs" />
                <div className="h-1 bg-[#0ECB81] rounded-xs" />
              </div>
            </button>

            {/* Bids only */}
            <button
              type="button"
              onClick={() => setViewMode('bids')}
              title="Bids Only"
              className={`p-1 rounded transition-colors ${
                viewMode === 'bids' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className="w-3.5 h-3 flex flex-col justify-between">
                <div className="h-2.5 bg-[#0ECB81] rounded-xs" />
              </div>
            </button>

            {/* Asks only */}
            <button
              type="button"
              onClick={() => setViewMode('asks')}
              title="Asks Only"
              className={`p-1 rounded transition-colors ${
                viewMode === 'asks' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className="w-3.5 h-3 flex flex-col justify-between">
                <div className="h-2.5 bg-[#F6465D] rounded-xs" />
              </div>
            </button>
          </div>
        )}
      </div>

      {activeTab === 'book' ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Table Column Headers */}
          <div className="px-3 py-1.5 bg-[#0E1117] text-[10px] text-slate-500 font-semibold font-mono grid grid-cols-3 border-b border-[#1E2329]/60">
            <span>Price ({currentPair.quoteAsset})</span>
            <span className="text-right">Size ({currentPair.baseAsset})</span>
            <span className="text-right">Total ({currentPair.quoteAsset})</span>
          </div>

          {/* Top Half: Asks (Red / Sell Orders) */}
          <div className="flex-1 overflow-y-auto divide-y divide-transparent font-mono text-[11px]">
            {displayedAsks.map((entry, idx) => (
              <div
                key={`ask-${entry.price}-${idx}`}
                onClick={() => onSelectPrice(entry.price)}
                className={`relative px-3 py-0.5 grid grid-cols-3 cursor-pointer group hover:bg-[#2B313A]/50 transition-colors ${
                  entry.flash === 'down' ? 'bg-red-500/25 animate-pulse' : ''
                }`}
                title={`Click to buy at ${formatPrice(entry.price)}`}
              >
                {/* Visual Depth Bar filling from right */}
                <div
                  className="absolute top-0 bottom-0 right-0 bg-[#F6465D]/12 pointer-events-none transition-all duration-300"
                  style={{ width: `${entry.depthPercent}%` }}
                />

                <span className="relative z-10 text-[#F6465D] font-semibold">
                  {formatPrice(entry.price)}
                </span>
                <span className="relative z-10 text-right text-slate-300">
                  {formatAmount(entry.amount)}
                </span>
                <span className="relative z-10 text-right text-slate-400">
                  {formatAmount(entry.total)}
                </span>
              </div>
            ))}
          </div>

          {/* Middle Spread & Last Price Bar */}
          <div className="px-3 py-2 bg-[#0B0E11] border-y border-[#1E2329] flex items-center justify-between font-mono">
            <div className="flex items-center space-x-2">
              <span className={`text-sm sm:text-base font-extrabold flex items-center ${
                currentPair.change24hPercent >= 0 ? 'text-[#0ECB81]' : 'text-[#F6465D]'
              }`}>
                {formatPrice(currentPair.lastPrice)}
                {currentPair.change24hPercent >= 0 ? (
                  <ArrowUpRight className="w-4 h-4 ml-0.5" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 ml-0.5" />
                )}
              </span>
              <span className="text-[10px] text-slate-500">
                ${formatPrice(currentPair.lastPrice)}
              </span>
            </div>

            <div className="text-right text-[10px] text-slate-400">
              <span className="text-slate-500 mr-1">Spread:</span>
              <span className="text-slate-300 font-semibold">{formatPrice(orderBook.spread)}</span>
              <span className="text-slate-500 ml-1">({orderBook.spreadPercent.toFixed(2)}%)</span>
            </div>
          </div>

          {/* Bottom Half: Bids (Green / Buy Orders) */}
          <div className="flex-1 overflow-y-auto divide-y divide-transparent font-mono text-[11px]">
            {displayedBids.map((entry, idx) => (
              <div
                key={`bid-${entry.price}-${idx}`}
                onClick={() => onSelectPrice(entry.price)}
                className={`relative px-3 py-0.5 grid grid-cols-3 cursor-pointer group hover:bg-[#2B313A]/50 transition-colors ${
                  entry.flash === 'up' ? 'bg-emerald-500/25 animate-pulse' : ''
                }`}
                title={`Click to sell at ${formatPrice(entry.price)}`}
              >
                {/* Visual Depth Bar filling from right */}
                <div
                  className="absolute top-0 bottom-0 right-0 bg-[#0ECB81]/12 pointer-events-none transition-all duration-300"
                  style={{ width: `${entry.depthPercent}%` }}
                />

                <span className="relative z-10 text-[#0ECB81] font-semibold">
                  {formatPrice(entry.price)}
                </span>
                <span className="relative z-10 text-right text-slate-300">
                  {formatAmount(entry.amount)}
                </span>
                <span className="relative z-10 text-right text-slate-400">
                  {formatAmount(entry.total)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Market Trades Tape View */
        <div className="flex-1 flex flex-col overflow-hidden font-mono text-[11px]">
          <div className="px-3 py-1.5 bg-[#0E1117] text-[10px] text-slate-500 font-semibold grid grid-cols-3 border-b border-[#1E2329]/60">
            <span>Price ({currentPair.quoteAsset})</span>
            <span className="text-right">Amount ({currentPair.baseAsset})</span>
            <span className="text-right">Time</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#1E2329]/30">
            {recentTrades.map((trade) => {
              const isBuy = trade.side === 'buy';
              return (
                <div
                  key={trade.id}
                  onClick={() => onSelectPrice(trade.price)}
                  className="px-3 py-1 grid grid-cols-3 items-center hover:bg-[#2B313A]/40 cursor-pointer transition-colors"
                >
                  <span className={`font-semibold ${isBuy ? 'text-[#0ECB81]' : 'text-[#F6465D]'}`}>
                    {formatPrice(trade.price)}
                  </span>
                  <span className="text-right text-slate-300">
                    {formatAmount(trade.amount)}
                  </span>
                  <span className="text-right text-slate-500 text-[10px]">
                    {trade.time}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
