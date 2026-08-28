import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  X, HeartHandshake, ExternalLink, Sparkles, CheckCircle2, 
  Coins, TrendingUp, Lock, CreditCard, Sprout, Leaf
} from 'lucide-react';
import { PAYPAL_MERCHANT_EMAIL } from '../utils';

interface KohaModalProps {
  onDonatePayPal: (usdAmount: number, honoraryHmx: number) => void;
  onClose: () => void;
}

const KOHA_TIERS = [
  { amount: 10, label: 'Seed Koha', hmxReward: 250, desc: 'Supports open ZKP verification compute for organic soil research.' },
  { amount: 25, label: 'Cultivator', hmxReward: 650, desc: 'Funds continuous telemetry feeds for clean energy microgrid nodes.' },
  { amount: 50, label: 'Guardian', hmxReward: 1400, desc: 'Accelerates epigenetic and microbiome public-domain open datasets.' },
  { amount: 100, label: 'Ecosystem Partner', hmxReward: 3000, desc: 'Sponsors blue carbon sink and ocean kelp afforestation data oracles.' }
];

export default function KohaModal({ onDonatePayPal, onClose }: KohaModalProps) {
  const [selectedTier, setSelectedTier] = useState<number>(25);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isCustom, setIsCustom] = useState(false);

  const activeAmount = isCustom ? Math.max(1, parseFloat(customAmount) || 1) : selectedTier;
  const honoraryHmx = isCustom ? Math.round(activeAmount * 25) : (KOHA_TIERS.find(t => t.amount === selectedTier)?.hmxReward || 500);
  const adBudget3Pct = Number((activeAmount * 0.03).toFixed(2));

  const handleConfirm = () => {
    onDonatePayPal(activeAmount, honoraryHmx);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl my-8 relative"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">Koha & Community Support</h3>
              <p className="text-xs text-slate-400">
                Voluntary gift & reciprocity for open regenerative data commons
              </p>
            </div>
          </div>

          <button
            id="koha-modal-close-btn"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close Koha modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/15 text-xs text-slate-300 leading-relaxed space-y-1.5">
            <div className="font-semibold text-emerald-400 flex items-center">
              <Leaf className="w-3.5 h-3.5 mr-1.5" />
              What is Koha?
            </div>
            <p className="text-[11px] text-slate-400">
              In traditional te ao Māori culture, <em>Koha</em> is an unconditional gift, contribution, or reciprocity that sustains the community. Your contributions support open-access verification of zero-knowledge datasets without vendor lock-in.
            </p>
          </div>

          {/* Tiers */}
          <div className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
              Select Koha Contribution
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              {KOHA_TIERS.map(tier => {
                const isSelected = !isCustom && selectedTier === tier.amount;
                return (
                  <button
                    key={tier.amount}
                    id={`koha-tier-${tier.amount}`}
                    type="button"
                    onClick={() => {
                      setSelectedTier(tier.amount);
                      setIsCustom(false);
                    }}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-md'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-baseline justify-between">
                      <span className={`text-base font-bold ${isSelected ? 'text-emerald-300' : 'text-white'}`}>
                        ${tier.amount} USD
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-400 font-mono">
                        +{tier.hmxReward} HMX
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-200 mt-1">{tier.label}</span>
                    <span className="text-[10px] text-slate-500 mt-1 leading-tight">{tier.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Amount Option */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsCustom(true)}
                className={`w-full p-3 rounded-2xl border text-xs font-semibold flex items-center justify-between transition-all ${
                  isCustom
                    ? 'bg-emerald-500/15 border-emerald-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span>Or Enter Custom Koha:</span>
                {isCustom && (
                  <span className="text-emerald-400 font-mono">+{honoraryHmx} Honorary HMX</span>
                )}
              </button>

              {isCustom && (
                <div className="mt-2 relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono font-bold">$</span>
                  <input
                    type="number"
                    min="5"
                    step="1"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="Enter USD amount (e.g. 75)"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-16 py-2.5 text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                    autoFocus
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono">USD</span>
                </div>
              )}
            </div>
          </div>

          {/* Recipient & Automated Ads Notice */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2 font-mono">
            <div className="flex justify-between">
              <span className="text-slate-500">PayPal Recipient:</span>
              <span className="text-emerald-400 font-bold">{PAYPAL_MERCHANT_EMAIL}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Honorary HMX Gift:</span>
              <span className="text-emerald-400 font-bold">+{honoraryHmx.toLocaleString()} HMX</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-800/80 text-purple-400">
              <span className="flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" />
                Google Ads 3% Growth Reinvestment:
              </span>
              <span>+${adBudget3Pct.toFixed(2)} USD</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5">
            <button
              id="koha-paypal-checkout-btn"
              onClick={handleConfirm}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              <CreditCard className="w-4 h-4" />
              <span>Proceed to Google Pay / PayPal Checkout (${activeAmount.toFixed(2)} USD)</span>
            </button>

            <a
              id="koha-direct-paypal-link"
              href={`https://www.paypal.com/paypalme/fluidmotiontv/${activeAmount}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 bg-slate-950 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold flex items-center justify-center transition-colors"
            >
              <span>Direct Link to PayPal.me</span>
              <ExternalLink className="w-3.5 h-3.5 ml-1.5 text-slate-500" />
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
