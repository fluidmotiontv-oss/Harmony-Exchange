import React, { useState } from 'react';
import { 
  TrendingUp, TrendingDown, ChevronDown, Search, 
  Star, Flame, ArrowUpRight, ArrowDownRight, Layers
} from 'lucide-react';
import { TradingPair } from '../../types/trading';

interface MarketTickerProps {
  currentPair: TradingPair;
  pairs: TradingPair[];
  onSelectPair: (pair: TradingPair) => void;
}

export default function MarketTicker({
  currentPair,
  pairs,
  onSelectPair
}: MarketTickerProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'gainers' | 'volume'>('all');

  const isPositive = currentPair.change24hPercent >= 0;

  // Filtered pairs for the dropdown
  const filteredPairs = pairs
    .filter(p => p.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || p.baseAsset.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (activeFilter === 'gainers') return b.change24hPercent - a.change24hPercent;
      if (activeFilter === 'volume') return b.turnover24h - a.turnover24h;
      return 0;
    });

  const formatPrice = (val: number, decimals: number) => {
    if (val < 1) return val.toFixed(decimals);
    return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: decimals });
  };

  const formatVolume = (val: number) => {
    if (val >= 1e9) return (val / 1e9).toFixed(2) + 'B';
    if (val >= 1e6) return (val / 1e6).toFixed(2) + 'M';
    if (val >= 1e3) return (val / 1e3).toFixed(2) + 'K';
    return val.toFixed(2);
  };

  return (
    <div className="bg-[#0B0E11] border-b border-[#1E2329] px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs select-none relative z-30">
      {/* Pair Switcher & Main Ticker */}
      <div className="flex items-center space-x-4">
        {/* Dropdown Trigger */}
        <div className="relative">
          <button
            id="pair-selector-dropdown-btn"
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#181A20] hover:bg-[#2B313A]/60 border border-[#2B313A] transition-all text-white"
          >
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-sm tracking-tight">{currentPair.symbol}</span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Expanded Market Selector Modal / Popover */}
          {dropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-80 sm:w-96 bg-[#181A20] border border-[#2B313A] rounded-2xl shadow-2xl overflow-hidden z-50">
              {/* Search Bar */}
              <div className="p-3 border-b border-[#2B313A]/80 bg-[#12161C]">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search market (e.g. ONE, BTC)..."
                    className="w-full pl-9 pr-3 py-1.5 bg-[#1E2329] border border-[#2B313A] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                    autoFocus
                  />
                </div>

                {/* Filter Pills */}
                <div className="flex items-center space-x-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => setActiveFilter('all')}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                      activeFilter === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    All Markets
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilter('gainers')}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                      activeFilter === 'gainers' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🔥 Top Gainers
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilter('volume')}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                      activeFilter === 'volume' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    📊 24h Volume
                  </button>
                </div>
              </div>

              {/* Pair Rows Header */}
              <div className="px-3 py-1.5 bg-[#0B0E11] text-[10px] text-slate-500 font-semibold grid grid-cols-3">
                <span>Pair</span>
                <span className="text-right">Last Price</span>
                <span className="text-right">24h Change</span>
              </div>

              {/* Pair Rows List */}
              <div className="max-h-64 overflow-y-auto divide-y divide-[#2B313A]/40">
                {filteredPairs.map(pair => {
                  const pairPositive = pair.change24hPercent >= 0;
                  return (
                    <button
                      key={pair.symbol}
                      type="button"
                      onClick={() => {
                        onSelectPair(pair);
                        setDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 grid grid-cols-3 items-center text-left hover:bg-[#2B313A]/50 transition-colors ${
                        pair.symbol === currentPair.symbol ? 'bg-emerald-500/10' : ''
                      }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-xs text-white">{pair.symbol}</span>
                      </div>

                      <div className="text-right font-mono text-xs text-slate-200">
                        ${formatPrice(pair.lastPrice, pair.priceDecimals)}
                      </div>

                      <div className="text-right font-mono text-xs font-semibold">
                        <span className={`px-1.5 py-0.5 rounded ${
                          pairPositive ? 'bg-emerald-500/15 text-[#0ECB81]' : 'bg-red-500/15 text-[#F6465D]'
                        }`}>
                          {pairPositive ? '+' : ''}{pair.change24hPercent.toFixed(2)}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Large Prominent Last Price */}
        <div className="flex items-baseline space-x-2">
          <div className={`text-lg sm:text-xl font-extrabold font-mono tracking-tight flex items-center ${
            isPositive ? 'text-[#0ECB81]' : 'text-[#F6465D]'
          }`}>
            <span>${formatPrice(currentPair.lastPrice, currentPair.priceDecimals)}</span>
            {isPositive ? (
              <ArrowUpRight className="w-4 h-4 ml-0.5" />
            ) : (
              <ArrowDownRight className="w-4 h-4 ml-0.5" />
            )}
          </div>
          <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
            ≈ ${formatPrice(currentPair.lastPrice, 2)} USD
          </span>
        </div>
      </div>

      {/* 24h Statistics Strip */}
      <div className="flex items-center space-x-4 sm:space-x-6 overflow-x-auto py-1 font-mono text-[11px]">
        {/* 24h Change */}
        <div>
          <span className="text-[10px] text-slate-500 block">24h Change</span>
          <span className={`font-semibold ${isPositive ? 'text-[#0ECB81]' : 'text-[#F6465D]'}`}>
            {isPositive ? '+' : ''}{currentPair.change24h >= 0 ? '+' : ''}
            {formatPrice(currentPair.change24h, currentPair.priceDecimals)} ({isPositive ? '+' : ''}{currentPair.change24hPercent.toFixed(2)}%)
          </span>
        </div>

        {/* 24h High */}
        <div>
          <span className="text-[10px] text-slate-500 block">24h High</span>
          <span className="text-slate-200 font-medium">
            ${formatPrice(currentPair.high24h, currentPair.priceDecimals)}
          </span>
        </div>

        {/* 24h Low */}
        <div>
          <span className="text-[10px] text-slate-500 block">24h Low</span>
          <span className="text-slate-200 font-medium">
            ${formatPrice(currentPair.low24h, currentPair.priceDecimals)}
          </span>
        </div>

        {/* 24h Volume Base */}
        <div>
          <span className="text-[10px] text-slate-500 block">24h Volume ({currentPair.baseAsset})</span>
          <span className="text-slate-200 font-medium">
            {formatVolume(currentPair.volume24h)}
          </span>
        </div>

        {/* 24h Turnover USDT */}
        <div className="hidden lg:block">
          <span className="text-[10px] text-slate-500 block">24h Turnover (USDT)</span>
          <span className="text-slate-200 font-medium">
            ${formatVolume(currentPair.turnover24h)}
          </span>
        </div>
      </div>
    </div>
  );
}
