import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, X, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { UserOrder } from '../../types/trading';

interface OrderConfirmModalProps {
  order: UserOrder | null;
  onClose: () => void;
}

export default function OrderConfirmModal({
  order,
  onClose
}: OrderConfirmModalProps) {
  if (!order) return null;

  const isBuy = order.side === 'buy';
  const isFilled = order.status === 'filled';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-[#12161C] border border-[#2B313A] rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl relative"
      >
        {/* Header */}
        <div className="p-4 border-b border-[#1E2329] bg-[#0B0E11] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              isFilled ? 'bg-emerald-500/15 text-emerald-400' : 'bg-cyan-500/15 text-cyan-400'
            }`}>
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                {isFilled ? 'Order Executed' : 'Order Submitted'}
              </h4>
              <span className="text-[10px] text-slate-400 font-mono">{order.id}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#181A20]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Details */}
        <div className="p-5 space-y-4 text-xs font-mono">
          <div className="p-3 bg-[#0B0E11] rounded-2xl border border-[#1E2329] space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Market:</span>
              <span className="text-white font-bold">{order.pair}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Side / Type:</span>
              <span className="font-bold flex items-center">
                <span className={`px-1.5 py-0.2 rounded text-[10px] mr-1 ${
                  isBuy ? 'bg-emerald-500/20 text-[#0ECB81]' : 'bg-red-500/20 text-[#F6465D]'
                }`}>
                  {order.side.toUpperCase()}
                </span>
                <span className="text-slate-300">{order.type.toUpperCase()}</span>
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Order Price:</span>
              <span className="text-slate-200">${order.price < 1 ? order.price.toFixed(5) : order.price.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount:</span>
              <span className="text-slate-200">{order.amount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Value:</span>
              <span className="text-emerald-400 font-bold">${order.total.toFixed(2)} USDT</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[#1E2329]">
              <span className="text-slate-500">Status:</span>
              <span className={`font-bold ${isFilled ? 'text-emerald-400' : 'text-cyan-400'}`}>
                {isFilled ? 'FILLED (100%)' : 'OPEN ON BOOK'}
              </span>
            </div>
          </div>

          <p className="text-[10px] text-slate-400 text-center">
            {isFilled 
              ? 'Your order matched against available liquidity and settled into your balance.'
              : 'Your limit order has been placed into the order book and will execute once the price matches.'}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
          >
            Confirm & Dismiss
          </button>
        </div>
      </motion.div>
    </div>
  );
}
