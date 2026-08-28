import React from 'react';
import { 
  Activity, ArrowUpRight, ArrowDownRight, Wallet, 
  Volume2, VolumeX, Shield, RefreshCw, Zap, ExternalLink,
  Layers, ChevronDown, CheckCircle2
} from 'lucide-react';
import { TradingPair, WalletBalances } from '../../types/trading';

interface TopHeaderProps {
  currentPair: TradingPair;
  pairs: TradingPair[];
  onSelectPair: (pair: TradingPair) => void;
  walletBalances: WalletBalances;
  wsConnected: boolean;
  pingMs: number;
  onToggleWs: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenDeposit: () => void;
  activeTab?: string;
  onNavigateTab?: (tab: 'trading' | 'marketplace' | 'wallet' | 'vault') => void;
}

export default function TopHeader({
  currentPair,
  pairs,
  onSelectPair,
  walletBalances,
  wsConnected,
  pingMs,
  onToggleWs,
  soundEnabled,
  onToggleSound,
  onOpenDeposit,
  activeTab = 'trading',
  onNavigateTab
}: TopHeaderProps) {
  // Calculate total portfolio net USD balance
  const totalBalanceUsd = Object.values(walletBalances).reduce((acc, asset) => {
    return acc + (asset.available + asset.locked) * asset.priceUsd;
  }, 0);

  return (
    <header className="bg-[#0B0E11] border-b border-[#1E2329] px-4 py-2.5 flex items-center justify-between text-xs select-none sticky top-0 z-40">
      {/* Brand Logo & Tagline */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-cyan-400 p-0.5 shadow-lg shadow-emerald-500/10 flex items-center justify-center">
            <div className="w-full h-full bg-[#0B0E11] rounded-[7px] flex items-center justify-center">
              <span className="font-extrabold text-sm tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-300">
                H
              </span>
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold text-sm text-white tracking-tight">Harmony</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Exchange
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono tracking-tight hidden sm:block">
              Institutional Spot Trading
            </span>
          </div>
        </div>

        {/* Live Pair Selector in Header */}
        <div className="h-6 w-[1px] bg-[#1E2329] hidden md:block" />

        <div className="relative group hidden sm:block">
          <div className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg bg-[#181A20] border border-[#2B313A] text-slate-200 cursor-pointer hover:border-slate-600 transition-colors">
            <span className="font-bold text-xs text-white">{currentPair.symbol}</span>
            <span className={`text-[11px] font-mono font-semibold ${
              currentPair.change24hPercent >= 0 ? 'text-[#0ECB81]' : 'text-[#F6465D]'
            }`}>
              {currentPair.change24hPercent >= 0 ? '+' : ''}{currentPair.change24hPercent.toFixed(2)}%
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>

          {/* Quick Dropdown menu */}
          <div className="absolute top-full left-0 mt-1 w-56 bg-[#181A20] border border-[#2B313A] rounded-xl shadow-2xl py-1 hidden group-hover:block z-50">
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#2B313A]/60">
              Hot Spot Pairs
            </div>
            {pairs.map(p => (
              <button
                key={p.symbol}
                type="button"
                onClick={() => onSelectPair(p)}
                className={`w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[#2B313A]/50 transition-colors ${
                  p.symbol === currentPair.symbol ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-xs">{p.symbol}</span>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="text-slate-200">${p.lastPrice < 1 ? p.lastPrice.toFixed(p.priceDecimals) : p.lastPrice.toLocaleString()}</div>
                  <div className={p.change24hPercent >= 0 ? 'text-[#0ECB81]' : 'text-[#F6465D]'}>
                    {p.change24hPercent >= 0 ? '+' : ''}{p.change24hPercent.toFixed(2)}%
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Global Navigation Tabs (Spot Trading, Marketplace, Vault, Wallet) */}
        {onNavigateTab && (
          <nav className="hidden lg:flex items-center space-x-1 ml-4 border-l border-[#1E2329] pl-4">
            <button
              type="button"
              onClick={() => onNavigateTab('trading')}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all flex items-center space-x-1.5 ${
                activeTab === 'trading'
                  ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Spot Trading</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('marketplace')}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all ${
                activeTab === 'marketplace'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Datasets
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('vault')}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all ${
                activeTab === 'vault'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Vault
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('wallet')}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all ${
                activeTab === 'wallet'
                  ? 'bg-slate-800 text-white border border-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Treasury
            </button>
          </nav>
        )}
      </div>

      {/* Right Controls: WebSockets Indicator, Portfolio, Sound, Quick Deposit */}
      <div className="flex items-center space-x-3 sm:space-x-4">
        {/* WebSocket Live Status Indicator */}
        <button
          id="ws-status-toggle"
          type="button"
          onClick={onToggleWs}
          title={wsConnected ? `WebSocket Streaming (${pingMs}ms latency) - Click to pause` : 'WebSocket Paused - Click to resume'}
          className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
            wsConnected 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20' 
              : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {wsConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${wsConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          </span>
          <span className="hidden md:inline font-mono">
            {wsConnected ? `Live / WS (${pingMs}ms)` : 'Stream Paused'}
          </span>
        </button>

        {/* Audio Synthesizer toggle */}
        <button
          id="toggle-trading-sound"
          type="button"
          onClick={onToggleSound}
          title={soundEnabled ? 'Audio Feedback Enabled' : 'Audio Feedback Muted'}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#181A20] transition-colors"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>

        {/* Net Wallet Portfolio Balance */}
        <div className="hidden lg:flex items-center space-x-2 px-3 py-1 rounded-lg bg-[#181A20] border border-[#2B313A]">
          <Wallet className="w-3.5 h-3.5 text-slate-400" />
          <div className="font-mono text-left">
            <span className="text-[9px] text-slate-400 block uppercase leading-none">Net Equity</span>
            <span className="font-bold text-xs text-white">
              ${totalBalanceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Quick Deposit Modal Trigger (features Google Pay & PayPal deposit) */}
        <button
          id="quick-deposit-btn"
          type="button"
          onClick={onOpenDeposit}
          className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-lg transition-all shadow-md shadow-emerald-500/10 flex items-center space-x-1.5 active:scale-[0.98]"
        >
          <Zap className="w-3.5 h-3.5 fill-current" />
          <span>Deposit</span>
        </button>
      </div>
    </header>
  );
}
