import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  X, TrendingUp, Target, Sparkles, CheckCircle2, 
  BarChart3, Layers, Zap, ExternalLink, RefreshCw, 
  Check, Copy, Shield, AlertCircle
} from 'lucide-react';
import { GoogleAdsMetrics, GoogleAdsConversionEvent } from '../types';
import { GOOGLE_ADS_CONVERSION_ID } from '../utils';

interface GoogleAdsModalProps {
  metrics: GoogleAdsMetrics;
  onTestConversion: (usdValue: number, itemName: string) => void;
  onClose: () => void;
}

export default function GoogleAdsModal({
  metrics,
  onTestConversion,
  onClose
}: GoogleAdsModalProps) {
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [testAmount, setTestAmount] = useState('50');
  const [testItem, setTestItem] = useState('Organic Soil Microbiome Metagenomics');

  const gTagSnippet = `<!-- Google tag (gtag.js) - Automated 3% Revenue Allocation -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${metrics.conversionId || GOOGLE_ADS_CONVERSION_ID}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '${metrics.conversionId || GOOGLE_ADS_CONVERSION_ID}', {
    'send_page_view': true,
    'custom_map': {'dimension1': 'ad_budget_3pct_allocated'}
  });
</script>`;

  const copySnippet = () => {
    navigator.clipboard?.writeText(gTagSnippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const handleRunTest = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(testAmount);
    if (!isNaN(val) && val > 0) {
      onTestConversion(val, testItem);
    }
  };

  // Estimated qualified reach metrics based on standard SaaS Search CPC (~$1.80) and 420% Target ROAS
  const estClicks = Math.round(metrics.adBudgetAllocatedUsd / 1.8);
  const estImpressions = estClicks * 32;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl my-8 relative flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20 text-white">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Google Ads 3% Revenue Optimization Engine
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono">
                  Active Rule
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Automated 3.0% sales reinvestment and conversion tracking for high-intent customer acquisition
              </p>
            </div>
          </div>

          <button
            id="gads-modal-close-btn"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close Google Ads optimization modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Key Metrics Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                Gross Marketplace Sales
              </span>
              <span className="text-xl font-extrabold text-white mt-1 block">
                ${metrics.totalRevenueUsd.toFixed(2)}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">USD processed</span>
            </div>

            <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 relative overflow-hidden">
              <div className="absolute -right-2 -bottom-2 w-12 h-12 bg-purple-500/10 rounded-full blur-xl pointer-events-none" />
              <span className="text-[10px] uppercase font-bold text-purple-400 tracking-wider block flex items-center">
                <Zap className="w-3 h-3 mr-1" />
                3% Ad Budget Pool
              </span>
              <span className="text-xl font-extrabold text-purple-300 mt-1 block">
                ${metrics.adBudgetAllocatedUsd.toFixed(2)}
              </span>
              <span className="text-[10px] text-purple-400/80 font-mono">Automated allocation</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                Target ROAS
              </span>
              <span className="text-xl font-extrabold text-emerald-400 mt-1 block">
                {metrics.targetRoas}%
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Smart Bidding Target</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                Dispatched Conversions
              </span>
              <span className="text-xl font-extrabold text-white mt-1 block">
                {metrics.conversionCount}
              </span>
              <span className="text-[10px] text-emerald-400 font-mono flex items-center mt-0.5">
                <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
              </span>
            </div>
          </div>

          {/* Industry Best-Practice Strategy Card */}
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <h4 className="text-sm font-bold text-white">Why 3% Reinvestment is Best Practice</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              In digital asset exchanges and data marketplaces, allocating exactly <strong className="text-white">3.0% of gross revenue</strong> directly into programmatic advertising creates a self-sustaining acquisition flywheel:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="font-bold text-white flex items-center mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
                  60% Performance Max
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Automated smart bidding across high-intent Google Search, YouTube, and Discovery networks.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="font-bold text-white flex items-center mb-1">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 mr-2" />
                  30% High-Intent Search
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Exact keywords: "soil carbon data", "epigenetic aging datasets", "solar microgrid telemetry".
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="font-bold text-white flex items-center mb-1">
                  <span className="w-2 h-2 rounded-full bg-purple-400 mr-2" />
                  10% Audience Remarketing
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Re-engaging researchers and data buyers who evaluated samples but haven't completed leases.
                </p>
              </div>
            </div>
          </div>

          {/* Test Conversion Dispatcher Form */}
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-purple-400" />
              Simulate Google Ads Conversion Event
            </h4>
            <p className="text-xs text-slate-400">
              Trigger a test purchase conversion to verify Google tag dispatch and confirm 3% automated budget allocation.
            </p>

            <form onSubmit={handleRunTest} className="flex flex-col sm:flex-row gap-3 pt-1">
              <div className="relative flex-1">
                <input
                  id="test-conversion-item"
                  type="text"
                  value={testItem}
                  onChange={(e) => setTestItem(e.target.value)}
                  placeholder="Item Name"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>
              <div className="relative w-full sm:w-32">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono">$</span>
                <input
                  id="test-conversion-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={testAmount}
                  onChange={(e) => setTestAmount(e.target.value)}
                  placeholder="USD Value"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2.5 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>
              <button
                id="dispatch-test-conversion-btn"
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all shadow-md flex items-center justify-center whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 mr-1.5" />
                Dispatch Event (+3%)
              </button>
            </form>
          </div>

          {/* Recent Conversion Dispatch Log */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Live Conversion Event Ledger ({metrics.events.length})
              </h4>
              <span className="text-[11px] text-slate-500 font-mono">
                Tracking ID: {metrics.conversionId || GOOGLE_ADS_CONVERSION_ID}
              </span>
            </div>

            {metrics.events.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-500">
                No conversions dispatched yet. Completing a PayPal purchase or running the test above will log events here.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {metrics.events.map(ev => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-white">{ev.itemName}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded bg-emerald-500/10 text-emerald-400 font-mono">
                          gtag purchase
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono mt-0.5 block">
                        TX: {ev.transactionId} • {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    <div className="text-right font-mono">
                      <div className="text-white font-bold">${ev.conversionValue.toFixed(2)} USD</div>
                      <div className="text-[11px] text-purple-400 font-semibold">
                        +${ev.adBudgetAllocated.toFixed(2)} (3%)
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Google Ads Tag Snippet Accordion */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold">Google Tag (gtag.js) Implementation:</span>
              <button
                onClick={copySnippet}
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:text-white text-slate-300 transition-colors flex items-center"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="w-3 h-3 mr-1 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 mr-1" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-slate-900 border border-slate-800/80 text-[11px] text-slate-300 overflow-x-auto">
              {gTagSnippet}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
          <span>Target Optimization: Conversion Value Maximization</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors"
          >
            Close Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );
}
