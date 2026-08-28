import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Check, Wallet, Zap, CreditCard, ArrowRight, 
  Smartphone, Copy, CheckCircle2, ShieldCheck 
} from 'lucide-react';
import { PAYPAL_MERCHANT_EMAIL } from '../../utils';

interface QuickDepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDepositSuccess: (amountUsdt: number, method: string) => void;
}

export default function QuickDepositModal({
  isOpen,
  onClose,
  onDepositSuccess
}: QuickDepositModalProps) {
  const [activeTab, setActiveTab] = useState<'instant' | 'googlepay' | 'crypto'>('instant');
  const [selectedAmount, setSelectedAmount] = useState<number>(1000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const depositAmount = customAmount ? parseFloat(customAmount) || 0 : selectedAmount;

  const handleInstantFaucet = () => {
    setIsProcessing(true);
    setTimeout(() => {
      onDepositSuccess(depositAmount, 'Instant Liquidity Bridge');
      setIsProcessing(false);
      onClose();
    }, 600);
  };

  const handleGooglePayDeposit = () => {
    setIsProcessing(true);
    setTimeout(() => {
      onDepositSuccess(depositAmount, 'Google Pay (1-Tap)');
      setIsProcessing(false);
      onClose();
    }, 1000);
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText('one1v6yq47x2k403pqkm329m7j7h0n56t8n49y23lz');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-[#12161C] border border-[#2B313A] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative"
      >
        {/* Header */}
        <div className="p-5 border-b border-[#1E2329] bg-[#0B0E11] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Deposit Trading Funds</h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Add USDT liquidity to trade on Harmony Exchange
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#181A20] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-[#1E2329] bg-[#0E1117] p-1.5 gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('instant')}
            className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center space-x-1.5 transition-all ${
              activeTab === 'instant'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400 fill-current" />
            <span>Instant Faucet</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('googlepay')}
            className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center space-x-1.5 transition-all ${
              activeTab === 'googlepay'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="font-bold flex items-center">
              <span className="text-[#4285F4]">G</span>
              <span className="text-white ml-0.5">Pay</span>
            </span>
            <span className="text-slate-500">/</span>
            <span className="text-[#0079C1]">PayPal</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('crypto')}
            className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center space-x-1.5 transition-all ${
              activeTab === 'crypto'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Crypto Address</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          {/* TAB 1: INSTANT DEMO / FAUCET */}
          {activeTab === 'instant' && (
            <div className="space-y-4">
              <div>
                <label className="text-[11px] text-slate-400 uppercase font-semibold block mb-2">
                  Select Deposit Amount (USDT)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[500, 1000, 5000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => { setSelectedAmount(amt); setCustomAmount(''); }}
                      className={`py-3 rounded-xl font-mono font-bold text-xs border transition-all ${
                        selectedAmount === amt && !customAmount
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 shadow-md'
                          : 'bg-[#181A20] text-slate-300 border-[#2B313A] hover:border-slate-600'
                      }`}
                    >
                      +${amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Or enter custom amount:
                </label>
                <div className="relative flex items-center bg-[#181A20] border border-[#2B313A] focus-within:border-emerald-500 rounded-xl overflow-hidden">
                  <span className="pl-3 text-slate-400 font-mono">$</span>
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="Enter amount..."
                    className="w-full px-2 py-2.5 bg-transparent text-white font-mono focus:outline-none"
                  />
                  <span className="pr-3 text-slate-400 font-mono font-semibold">USDT</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Instant simulation balance credited directly to your local session wallet.</span>
              </div>

              <button
                type="button"
                disabled={isProcessing || depositAmount <= 0}
                onClick={handleInstantFaucet}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isProcessing ? (
                  <span>Crediting ${depositAmount.toLocaleString()} USDT...</span>
                ) : (
                  <>
                    <span>Credit ${depositAmount.toLocaleString()} USDT to Wallet</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* TAB 2: GOOGLE PAY & PAYPAL */}
          {activeTab === 'googlepay' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-black border border-slate-800 text-center space-y-2">
                <span className="text-[10px] text-slate-400 uppercase font-mono tracking-wider block">
                  Official Merchant Checkout
                </span>
                <div className="text-xl font-bold text-white font-mono">
                  ${depositAmount.toFixed(2)} USD
                </div>
                <p className="text-[11px] text-slate-400">
                  Recipient: <span className="text-emerald-400 font-mono">{PAYPAL_MERCHANT_EMAIL}</span>
                </p>
              </div>

              <div className="space-y-2">
                {/* Official 1-Tap Google Pay Button */}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleGooglePayDeposit}
                  className="w-full h-12 bg-black hover:bg-zinc-900 text-white rounded-full font-bold text-sm flex items-center justify-center transition-all shadow-xl border border-zinc-800"
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-zinc-300 font-medium">Deposit with</span>
                    <span className="font-bold flex items-center">
                      <span className="text-[#4285F4]">G</span>
                      <span className="text-white ml-0.5">Pay</span>
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">(${depositAmount.toFixed(2)})</span>
                  </div>
                </button>

                <p className="text-[10px] text-center text-slate-500">
                  Biometric authorization & PayPal Orders V2 tokenization
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: CRYPTO ADDRESS */}
          {activeTab === 'crypto' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-center">
                <span className="text-[10px] text-slate-400 font-mono uppercase block">
                  Deposit Network: Harmony ONE (Mainnet) / USDT
                </span>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-[11px] text-slate-200">
                  <span className="truncate max-w-[260px]">one1v6yq47x2k403pqkm329m7j7h0n56t8n49y23lz</span>
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="p-1 rounded text-slate-400 hover:text-white"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <p className="text-[10px] text-slate-400">
                  Send only Harmony ONE or Bridged USDT to this address. Expected confirmation: 2 seconds.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onDepositSuccess(2500, 'On-Chain Harmony ONE Deposit');
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
              >
                Simulate Inbound Deposit (+2,500 USDT)
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
