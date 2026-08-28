import React, { useState, useMemo } from 'react';
import { Transaction, UserState } from '../types';
import { motion } from 'motion/react';
import { 
  ArrowUpRight, ArrowDownLeft, Plus, History, Coins, ExternalLink, 
  Clock, KeyRound, Download, RefreshCw, CheckCircle2, Shield, 
  Wallet as WalletIcon, Sparkles, Filter, ChevronRight, CreditCard,
  TrendingUp, HeartHandshake, Zap, Check, AlertCircle, ShoppingCart
} from 'lucide-react';
import { 
  exportTransactionsCsv, TOKEN_PACKS, TokenPack, 
  PAYPAL_MERCHANT_EMAIL, hmxToUsd, usdToHmx 
} from '../utils';

interface WalletProps {
  userState: UserState;
  onDeposit: (amount: number) => void;
  onReset?: () => void;
  onOpenPayPalPack: (pack: TokenPack) => void;
  onOpenCustomPayPal: (usdAmount: number, hmxAmount: number) => void;
  onOpenKoha: () => void;
  onOpenGoogleAds: () => void;
}

export default function Wallet({
  userState,
  onDeposit,
  onReset,
  onOpenPayPalPack,
  onOpenCustomPayPal,
  onOpenKoha,
  onOpenGoogleAds
}: WalletProps) {
  const [depositAmount, setDepositAmount] = useState('1000');
  const [customHmxAmount, setCustomHmxAmount] = useState('2000');
  const [txFilter, setTxFilter] = useState<'all' | 'purchase' | 'rental' | 'deposit' | 'koha'>('all');
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const walletAddress = '0x8A9F342B...E21C901';

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(depositAmount);
    if (!isNaN(amt) && amt > 0) {
      onDeposit(amt);
      setDepositAmount('1000');
    }
  };

  const handleQuickDeposit = (amt: number) => {
    onDeposit(amt);
  };

  const handleCustomPayPalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hmx = parseInt(customHmxAmount, 10);
    if (!isNaN(hmx) && hmx >= 100) {
      const usd = hmxToUsd(hmx);
      onOpenCustomPayPal(usd, hmx);
    }
  };

  const activeRentalsCount = userState.rentedAssets.filter(r => r.expiresAt > Date.now()).length;

  const totalSpent = useMemo(() => {
    return userState.transactions
      .filter(tx => tx.type === 'purchase' || tx.type === 'rental')
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [userState.transactions]);

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'all') return userState.transactions;
    return userState.transactions.filter(tx => tx.type === txFilter);
  }, [userState.transactions, txFilter]);

  const handleCopyAddress = () => {
    navigator.clipboard?.writeText('0x8A9F342BC1999201E21C901');
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const customUsdPrice = hmxToUsd(parseInt(customHmxAmount, 10) || 0);
  const adsMetrics = userState.googleAds;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Top Banner: Balance Card + Quick PayPal & Koha Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Balance & Key Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-7 relative overflow-hidden flex flex-col justify-between"
        >
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 blur-3xl -mr-24 -mt-24 rounded-full pointer-events-none" />

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 flex items-center">
                <Coins className="w-4 h-4 mr-2 text-emerald-400" />
                Available Liquidity Balance
              </span>
              <div className="flex items-center space-x-2 text-xs font-mono">
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {userState.ownedAssets.length} Perpetual
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                  {activeRentalsCount} Leased
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-baseline gap-3 mt-3">
              <span className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
                {userState.balance.toLocaleString()}
              </span>
              <span className="text-emerald-400 font-bold text-xl sm:text-2xl">HMX</span>
              <span className="text-xs text-slate-400 font-mono bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                ≈ ${hmxToUsd(userState.balance).toFixed(2)} USD
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              HMX is the native settlement token used to purchase perpetual licenses and time-locked cryptographic leases.
            </p>
          </div>

          {/* PayPal Merchant & Quick Actions Banner */}
          <div className="my-5 p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-slate-400">Live PayPal Checkout Recipient:</span>
                <span className="text-white font-mono font-bold">{PAYPAL_MERCHANT_EMAIL}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  id="wallet-open-koha-btn"
                  onClick={onOpenKoha}
                  className="px-3 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/25 transition-colors font-medium flex items-center"
                >
                  <HeartHandshake className="w-3.5 h-3.5 mr-1" />
                  <span>Koha / Support</span>
                </button>
              </div>
            </div>

            {/* Google Ads 3% Automated Engine Status Pill */}
            <div 
              onClick={onOpenGoogleAds}
              className="p-2.5 rounded-xl bg-purple-950/20 border border-purple-500/20 hover:border-purple-500/40 cursor-pointer transition-all flex items-center justify-between group"
            >
              <div className="flex items-center space-x-2 text-xs">
                <TrendingUp className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                <div>
                  <span className="text-purple-300 font-bold">Google Ads 3% Optimization Engine</span>
                  <span className="text-[11px] text-purple-400/80 ml-2 hidden sm:inline">
                    Automated 3% reinvestment into customer acquisition
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-xs font-mono">
                <span className="text-purple-300 font-bold">
                  ${adsMetrics?.adBudgetAllocatedUsd.toFixed(2) || '0.00'} USD
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-purple-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-3 gap-3 my-2 pt-3 border-t border-slate-800/80 text-xs font-mono">
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/70">
              <span className="text-slate-500 text-[10px] uppercase block">Total Deployed</span>
              <span className="text-white font-bold text-sm">{totalSpent.toLocaleString()} HMX</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/70">
              <span className="text-slate-500 text-[10px] uppercase block">Transactions</span>
              <span className="text-white font-bold text-sm">{userState.transactions.length} txs</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/70">
              <span className="text-slate-500 text-[10px] uppercase block">PayPal Settlement</span>
              <span className="text-emerald-400 font-bold text-sm flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Active
              </span>
            </div>
          </div>

          {/* Footer of Balance Card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
            <button
              id="copy-wallet-address-btn"
              onClick={handleCopyAddress}
              className="px-3.5 py-2 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 hover:text-white transition-colors flex items-center justify-between sm:justify-start group"
            >
              <span className="mr-2">{walletAddress}</span>
              {copiedAddress ? (
                <span className="text-emerald-400 text-[11px] font-semibold">Copied!</span>
              ) : (
                <span className="text-slate-500 text-[11px] group-hover:text-slate-300">Copy</span>
              )}
            </button>

            <div className="flex items-center space-x-3 text-xs text-slate-400">
              {onReset && (
                <button
                  id="reset-demo-wallet-btn"
                  onClick={() => setShowResetConfirm(true)}
                  className="text-slate-500 hover:text-rose-400 transition-colors text-xs flex items-center"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1" />
                  Reset Demo State
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Custom PayPal Token Calculator & Direct Faucet */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center">
                <span className="font-bold flex items-center mr-2 text-xs">
                  <span className="text-[#4285F4]">G</span>
                  <span className="text-white ml-0.5">Pay</span>
                </span>
                <span className="text-slate-500 mr-2">/</span>
                <span className="text-[#0079C1]">PayPal</span>
                <span className="text-slate-300 ml-2">Checkout</span>
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Direct
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Enter any amount of HMX to calculate the USD value and checkout via Google Pay or PayPal.
            </p>

            <form onSubmit={handleCustomPayPalSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  HMX Token Quantity
                </label>
                <div className="relative">
                  <input
                    id="custom-paypal-hmx-input"
                    type="number"
                    min="100"
                    step="100"
                    value={customHmxAmount}
                    onChange={(e) => setCustomHmxAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-3.5 pr-14 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-[#FFC439]"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <span className="text-slate-500 text-xs font-mono font-semibold">HMX</span>
                  </div>
                </div>
              </div>

              {/* Price Calculation Box */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Price Rate:</span>
                  <span>1 HMX = $0.05 USD</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Gross USD:</span>
                  <span className="text-white font-bold">${customUsdPrice.toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between text-purple-400 pt-1 border-t border-slate-800">
                  <span>Google Ads 3% Auto-Fund:</span>
                  <span>+${(customUsdPrice * 0.03).toFixed(2)} USD</span>
                </div>
              </div>

              <button
                id="custom-paypal-checkout-btn"
                type="submit"
                className="w-full py-3 bg-black hover:bg-zinc-900 border border-zinc-700 text-white font-bold text-xs rounded-xl flex items-center justify-center transition-all shadow-md active:scale-[0.99] space-x-1.5"
              >
                <span className="font-bold flex items-center text-xs">
                  <span className="text-[#4285F4]">G</span>
                  <span className="text-white ml-0.5">Pay</span>
                </span>
                <span className="text-slate-500">/</span>
                <span className="text-[#0079C1] font-bold">PayPal</span>
                <span className="text-slate-200">Checkout (${customUsdPrice.toFixed(2)} USD)</span>
              </button>
            </form>
          </div>

          {/* Test Faucet Quick Deposit option */}
          <div className="pt-4 mt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Or Testnet Mint Faucet
              </span>
              <button
                type="button"
                onClick={() => handleQuickDeposit(1000)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 font-mono"
              >
                +1,000 Free
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[500, 1000, 2500].map(amt => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickDeposit(amt)}
                  className="py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-slate-300 transition-colors text-center"
                >
                  +{amt}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Curated HMX Token Packs Storefront */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12 }}
        className="space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center">
              <ShoppingCart className="w-5 h-5 mr-2 text-emerald-400" />
              Purchase HMX Token Liquidity Packs (Google Pay & PayPal)
            </h3>
            <p className="text-xs text-slate-400">
              Official merchant token packages sent directly to <span className="text-white font-mono">{PAYPAL_MERCHANT_EMAIL}</span>. Includes 3% automated Google Ads optimization.
            </p>
          </div>
          <span className="text-xs text-emerald-400 font-mono font-semibold bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20 self-start sm:self-auto">
            Instant Credit & Minting
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TOKEN_PACKS.map(pack => (
            <div
              key={pack.id}
              id={`token-pack-card-${pack.id}`}
              className={`p-5 rounded-3xl border flex flex-col justify-between transition-all relative overflow-hidden ${
                pack.badge === 'Most Popular'
                  ? 'bg-slate-900 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              {pack.badge && (
                <div className="absolute top-3 right-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    pack.badge === 'Most Popular'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  }`}>
                    {pack.badge}
                  </span>
                </div>
              )}

              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {pack.name}
                </span>

                <div className="flex items-baseline space-x-1.5 mt-2">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white">
                    ${pack.priceUsd.toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">USD</span>
                </div>

                <div className="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Tokens:</span>
                    <span className="text-emerald-400 font-bold">
                      {(pack.hmx + pack.bonusHmx).toLocaleString()} HMX
                    </span>
                  </div>
                  {pack.bonusHmx > 0 && (
                    <div className="flex items-center justify-between text-[11px] font-mono text-emerald-400">
                      <span>Bonus:</span>
                      <span>+{pack.bonusHmx} Free HMX</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] font-mono text-purple-400 pt-1 border-t border-slate-800/80">
                    <span>3% Ads Reinvest:</span>
                    <span>+${(pack.priceUsd * 0.03).toFixed(2)}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                  {pack.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-800/80">
                <button
                  id={`buy-pack-paypal-${pack.id}`}
                  onClick={() => onOpenPayPalPack(pack)}
                  className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 transition-all shadow-md"
                >
                  <span className="font-bold flex items-center text-xs">
                    <span className="text-[#4285F4]">G</span>
                    <span className="text-white ml-0.5">Pay</span>
                  </span>
                  <span className="text-slate-500">/</span>
                  <span className="text-[#0079C1] font-bold">PayPal</span>
                  <span className="text-slate-300 font-mono">(${pack.priceUsd.toFixed(2)})</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Transaction History & Export Ledger */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <History className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">Cryptographic Transaction Ledger</h3>
              <p className="text-xs text-slate-400">
                Complete verifiable audit log of HMX transfers, PayPal settlements, and 3% Google Ads allocations
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-auto">
            {/* Transaction Filter Chips */}
            <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
              {(['all', 'purchase', 'rental', 'deposit', 'koha'] as const).map(t => (
                <button
                  key={t}
                  id={`tx-filter-${t}`}
                  onClick={() => setTxFilter(t)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md capitalize transition-all ${
                    txFilter === t ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Export CSV Button */}
            <button
              id="export-ledger-csv-btn"
              onClick={() => exportTransactionsCsv(userState.transactions)}
              title="Download CSV Ledger"
              className="px-3 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors border border-slate-700 flex items-center"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              CSV
            </button>
          </div>
        </div>

        {/* Ledger Entries */}
        <div className="space-y-2.5">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No transactions matching the selected filter.
            </div>
          ) : (
            filteredTransactions.map((tx) => (
              <div
                id={`tx-row-${tx.id}`}
                key={tx.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:bg-slate-800/30 transition-colors gap-3"
              >
                <div className="flex items-start sm:items-center space-x-3.5">
                  <div className={`p-2.5 rounded-xl flex-shrink-0 ${
                    tx.type === 'deposit' 
                      ? 'bg-emerald-500/10 text-emerald-400' 
                      : tx.type === 'rental'
                      ? 'bg-amber-500/10 text-amber-400'
                      : tx.type === 'koha'
                      ? 'bg-purple-500/10 text-purple-400'
                      : 'bg-blue-500/10 text-blue-400'
                  }`}>
                    {tx.type === 'deposit' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : tx.type === 'rental' ? (
                      <Clock className="w-4 h-4" />
                    ) : tx.type === 'koha' ? (
                      <HeartHandshake className="w-4 h-4" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-xs sm:text-sm text-white">
                        {tx.type === 'purchase'
                          ? `Perpetual License: ${tx.assetTitle}`
                          : tx.type === 'rental'
                          ? `Data Lease (${tx.durationDays || 30} Days): ${tx.assetTitle}`
                          : tx.type === 'koha'
                          ? `Koha Contribution (fluidmotiontv@gmail.com)`
                          : tx.paymentMethod === 'paypal'
                          ? `PayPal Token Liquidity Purchase`
                          : 'Faucet Token Deposit'}
                      </p>

                      {tx.paymentMethod === 'paypal' && (
                        <span className="px-2 py-0.5 rounded-md bg-[#0079C1]/15 text-[#0079C1] border border-[#0079C1]/30 text-[10px] font-bold font-mono">
                          PayPal (${tx.usdAmount?.toFixed(2)} USD)
                        </span>
                      )}

                      {tx.adBudgetAllocated !== undefined && tx.adBudgetAllocated > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[10px] font-bold font-mono flex items-center">
                          <TrendingUp className="w-2.5 h-2.5 mr-1" />
                          +${tx.adBudgetAllocated.toFixed(2)} Ads (3%)
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono mt-1">
                      <span>{new Date(tx.timestamp).toLocaleString()}</span>
                      <span>•</span>
                      <span className="text-slate-400">ID: {tx.id.substring(0, 16)}</span>
                      {tx.paypalOrderId && (
                        <>
                          <span>•</span>
                          <span className="text-slate-400">Order: {tx.paypalOrderId}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right sm:self-center flex sm:flex-col items-center sm:items-end justify-between sm:justify-center">
                  <p className={`font-mono font-bold text-xs sm:text-sm ${
                    tx.type === 'deposit' || tx.type === 'koha'
                      ? 'text-emerald-400' 
                      : tx.type === 'rental'
                      ? 'text-amber-400'
                      : 'text-slate-200'
                  }`}>
                    {tx.type === 'deposit' || tx.type === 'koha' ? '+' : '-'}{tx.amount.toLocaleString()} HMX
                  </p>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded bg-slate-900 border border-slate-800 text-slate-400 mt-0.5">
                    {tx.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
          >
            <h4 className="text-base font-bold text-white">Reset Demo Environment?</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              This will restore the initial 2,500 HMX grant, clear your acquired perpetual licenses, and reset active leases.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-3.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowResetConfirm(false);
                  onReset?.();
                }}
                className="px-4 py-1.5 bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs rounded-xl transition-colors"
              >
                Confirm Reset
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
