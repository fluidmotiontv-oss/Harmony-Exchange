import React, { useState, useEffect } from 'react';
import { 
  Plus, Minus, Wallet, ArrowDown, ArrowUp, 
  HelpCircle, ShieldCheck, Zap, Info, Check 
} from 'lucide-react';
import { 
  OrderSide, OrderType, TradingPair, 
  WalletBalances, UserOrder 
} from '../../types/trading';

interface TradeTerminalProps {
  currentPair: TradingPair;
  walletBalances: WalletBalances;
  selectedPriceFromBook?: number;
  onPlaceOrder: (order: {
    pair: string;
    side: OrderSide;
    type: OrderType;
    price: number;
    amount: number;
    total: number;
  }) => void;
  onOpenDeposit: () => void;
}

export default function TradeTerminal({
  currentPair,
  walletBalances,
  selectedPriceFromBook,
  onPlaceOrder,
  onOpenDeposit
}: TradeTerminalProps) {
  const [side, setSide] = useState<OrderSide>('buy');
  const [orderType, setOrderType] = useState<OrderType>('limit');
  const [priceInput, setPriceInput] = useState<string>(currentPair.lastPrice.toString());
  const [amountInput, setAmountInput] = useState<string>('');
  const [totalInput, setTotalInput] = useState<string>('');
  const [percentSlider, setPercentSlider] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync selected price from order book clicks
  useEffect(() => {
    if (selectedPriceFromBook !== undefined && orderType === 'limit') {
      const priceStr = selectedPriceFromBook < 1 
        ? selectedPriceFromBook.toFixed(currentPair.priceDecimals) 
        : selectedPriceFromBook.toString();
      setPriceInput(priceStr);

      const amtNum = parseFloat(amountInput);
      if (!isNaN(amtNum) && amtNum > 0) {
        setTotalInput((amtNum * selectedPriceFromBook).toFixed(2));
      }
    }
  }, [selectedPriceFromBook, currentPair.priceDecimals, orderType]);

  // Update default price when current pair changes
  useEffect(() => {
    setPriceInput(currentPair.lastPrice < 1 
      ? currentPair.lastPrice.toFixed(currentPair.priceDecimals) 
      : currentPair.lastPrice.toString()
    );
    setAmountInput('');
    setTotalInput('');
    setPercentSlider(0);
    setErrorMessage(null);
  }, [currentPair]);

  // Wallet balances
  const quoteAsset = walletBalances[currentPair.quoteAsset] || { available: 0, symbol: currentPair.quoteAsset };
  const baseAsset = walletBalances[currentPair.baseAsset] || { available: 0, symbol: currentPair.baseAsset };

  const availableBalance = side === 'buy' ? quoteAsset.available : baseAsset.available;
  const balanceSymbol = side === 'buy' ? currentPair.quoteAsset : currentPair.baseAsset;

  // Handle Amount change
  const handleAmountChange = (val: string) => {
    setAmountInput(val);
    setErrorMessage(null);
    const num = parseFloat(val);
    const priceNum = orderType === 'market' ? currentPair.lastPrice : parseFloat(priceInput);

    if (!isNaN(num) && !isNaN(priceNum) && priceNum > 0) {
      const total = num * priceNum;
      setTotalInput(total.toFixed(2));

      // Calculate slider percentage
      if (side === 'buy') {
        const pct = quoteAsset.available > 0 ? Math.min(100, Math.round((total / quoteAsset.available) * 100)) : 0;
        setPercentSlider(pct);
      } else {
        const pct = baseAsset.available > 0 ? Math.min(100, Math.round((num / baseAsset.available) * 100)) : 0;
        setPercentSlider(pct);
      }
    } else {
      setTotalInput('');
      setPercentSlider(0);
    }
  };

  // Handle Total change
  const handleTotalChange = (val: string) => {
    setTotalInput(val);
    setErrorMessage(null);
    const num = parseFloat(val);
    const priceNum = orderType === 'market' ? currentPair.lastPrice : parseFloat(priceInput);

    if (!isNaN(num) && !isNaN(priceNum) && priceNum > 0) {
      const amt = num / priceNum;
      setAmountInput(amt < 1 ? amt.toFixed(currentPair.amountDecimals) : amt.toFixed(2));

      if (side === 'buy') {
        const pct = quoteAsset.available > 0 ? Math.min(100, Math.round((num / quoteAsset.available) * 100)) : 0;
        setPercentSlider(pct);
      } else {
        const pct = baseAsset.available > 0 ? Math.min(100, Math.round((amt / baseAsset.available) * 100)) : 0;
        setPercentSlider(pct);
      }
    } else {
      setAmountInput('');
      setPercentSlider(0);
    }
  };

  // Handle Price change
  const handlePriceChange = (val: string) => {
    setPriceInput(val);
    setErrorMessage(null);
    const priceNum = parseFloat(val);
    const amtNum = parseFloat(amountInput);
    if (!isNaN(priceNum) && !isNaN(amtNum)) {
      setTotalInput((amtNum * priceNum).toFixed(2));
    }
  };

  // Quick percentage buttons (25%, 50%, 75%, 100%)
  const handleSelectPercentage = (pct: number) => {
    setPercentSlider(pct);
    setErrorMessage(null);
    const priceNum = orderType === 'market' ? currentPair.lastPrice : parseFloat(priceInput);
    if (isNaN(priceNum) || priceNum <= 0) return;

    if (side === 'buy') {
      const targetSpend = quoteAsset.available * (pct / 100);
      const computedAmount = targetSpend / priceNum;
      setAmountInput(computedAmount < 1 ? computedAmount.toFixed(currentPair.amountDecimals) : computedAmount.toFixed(2));
      setTotalInput(targetSpend.toFixed(2));
    } else {
      const targetAmount = baseAsset.available * (pct / 100);
      setAmountInput(targetAmount < 1 ? targetAmount.toFixed(currentPair.amountDecimals) : targetAmount.toFixed(2));
      setTotalInput((targetAmount * priceNum).toFixed(2));
    }
  };

  // Stepper increment/decrement
  const stepPrice = (dir: 'up' | 'down') => {
    const step = Math.pow(10, -currentPair.priceDecimals);
    const current = parseFloat(priceInput) || currentPair.lastPrice;
    const next = dir === 'up' ? current + step : Math.max(step, current - step);
    handlePriceChange(next < 1 ? next.toFixed(currentPair.priceDecimals) : next.toFixed(2));
  };

  // Submit Order
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const priceNum = orderType === 'market' ? currentPair.lastPrice : parseFloat(priceInput);
    const amountNum = parseFloat(amountInput);
    const totalNum = parseFloat(totalInput);

    if (isNaN(priceNum) || priceNum <= 0) {
      setErrorMessage('Please enter a valid price.');
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      setErrorMessage('Please specify an order amount.');
      return;
    }
    if (amountNum < currentPair.minAmount) {
      setErrorMessage(`Minimum order size is ${currentPair.minAmount} ${currentPair.baseAsset}.`);
      return;
    }

    // Check balance
    if (side === 'buy') {
      if (totalNum > quoteAsset.available) {
        setErrorMessage(`Insufficient ${currentPair.quoteAsset} balance. You need $${totalNum.toFixed(2)}.`);
        return;
      }
    } else {
      if (amountNum > baseAsset.available) {
        setErrorMessage(`Insufficient ${currentPair.baseAsset} balance. You have ${baseAsset.available.toLocaleString()} ${currentPair.baseAsset}.`);
        return;
      }
    }

    onPlaceOrder({
      pair: currentPair.symbol,
      side,
      type: orderType,
      price: priceNum,
      amount: amountNum,
      total: totalNum
    });

    // Reset inputs
    setAmountInput('');
    setTotalInput('');
    setPercentSlider(0);
  };

  return (
    <div className="bg-[#12161C] border border-[#1E2329] rounded-2xl flex flex-col p-3 sm:p-4 select-none text-xs">
      {/* Side Toggle: BUY vs SELL */}
      <div className="flex bg-[#181A20] p-1 rounded-xl border border-[#2B313A]/60 mb-3">
        <button
          id="btn-select-buy"
          type="button"
          onClick={() => { setSide('buy'); setErrorMessage(null); }}
          className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center space-x-1.5 ${
            side === 'buy'
              ? 'bg-[#0ECB81] text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>Buy {currentPair.baseAsset}</span>
        </button>

        <button
          id="btn-select-sell"
          type="button"
          onClick={() => { setSide('sell'); setErrorMessage(null); }}
          className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center space-x-1.5 ${
            side === 'sell'
              ? 'bg-[#F6465D] text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span>Sell {currentPair.baseAsset}</span>
        </button>
      </div>

      {/* Order Type: Limit vs Market */}
      <div className="flex items-center space-x-4 mb-3 border-b border-[#1E2329] pb-2 text-slate-400">
        <button
          id="btn-type-limit"
          type="button"
          onClick={() => setOrderType('limit')}
          className={`font-semibold transition-colors pb-1 relative ${
            orderType === 'limit' ? 'text-white' : 'hover:text-slate-200'
          }`}
        >
          Limit
          {orderType === 'limit' && (
            <span className="absolute bottom-[-9px] left-0 right-0 h-[2px] bg-emerald-500 rounded-full" />
          )}
        </button>

        <button
          id="btn-type-market"
          type="button"
          onClick={() => setOrderType('market')}
          className={`font-semibold transition-colors pb-1 relative ${
            orderType === 'market' ? 'text-white' : 'hover:text-slate-200'
          }`}
        >
          Market
          {orderType === 'market' && (
            <span className="absolute bottom-[-9px] left-0 right-0 h-[2px] bg-emerald-500 rounded-full" />
          )}
        </button>
      </div>

      {/* Available Balance display */}
      <div className="flex items-center justify-between text-slate-400 text-[11px] mb-3 bg-[#0B0E11] p-2 rounded-xl border border-[#1E2329]">
        <div className="flex items-center space-x-1.5">
          <Wallet className="w-3.5 h-3.5 text-slate-400" />
          <span>Avail:</span>
          <span className="font-mono text-slate-200 font-semibold">
            {availableBalance.toLocaleString('en-US', { maximumFractionDigits: side === 'buy' ? 2 : currentPair.amountDecimals })} {balanceSymbol}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenDeposit}
          className="text-emerald-400 hover:text-emerald-300 font-semibold text-[10px] flex items-center"
        >
          <Plus className="w-3 h-3 mr-0.5" />
          Deposit
        </button>
      </div>

      {/* Inputs Form */}
      <form onSubmit={handleSubmit} className="space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          {/* PRICE INPUT */}
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold mb-1 flex justify-between">
              <span>Price</span>
              {orderType === 'limit' && (
                <button
                  type="button"
                  onClick={() => handlePriceChange(currentPair.lastPrice.toString())}
                  className="text-emerald-400 hover:underline lowercase font-normal"
                >
                  last price
                </button>
              )}
            </label>

            {orderType === 'limit' ? (
              <div className="relative flex items-center bg-[#181A20] border border-[#2B313A] focus-within:border-emerald-500 rounded-xl overflow-hidden">
                <input
                  id="trade-price-input"
                  type="number"
                  step="any"
                  value={priceInput}
                  onChange={(e) => handlePriceChange(e.target.value)}
                  className="w-full px-3 py-2 bg-transparent text-white font-mono text-xs focus:outline-none"
                  placeholder="0.00"
                />
                <div className="flex items-center pr-2 space-x-1.5">
                  <span className="text-[10px] text-slate-400 font-mono font-semibold">
                    {currentPair.quoteAsset}
                  </span>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => stepPrice('up')}
                      className="text-slate-400 hover:text-white p-0.5"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepPrice('down')}
                      className="text-slate-400 hover:text-white p-0.5"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-3 py-2 bg-[#181A20] border border-[#2B313A] rounded-xl text-slate-400 font-mono text-xs flex justify-between items-center">
                <span>Market Price (Best Execution)</span>
                <span className="text-[10px] text-slate-500 font-mono">{currentPair.quoteAsset}</span>
              </div>
            )}
          </div>

          {/* AMOUNT INPUT */}
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold mb-1 block">
              Amount
            </label>
            <div className="relative flex items-center bg-[#181A20] border border-[#2B313A] focus-within:border-emerald-500 rounded-xl overflow-hidden">
              <input
                id="trade-amount-input"
                type="number"
                step="any"
                value={amountInput}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="w-full px-3 py-2 bg-transparent text-white font-mono text-xs focus:outline-none"
                placeholder="0.00"
              />
              <span className="pr-3 text-[10px] text-slate-400 font-mono font-semibold">
                {currentPair.baseAsset}
              </span>
            </div>
          </div>

          {/* QUICK PERCENTAGE BUTTONS (25%, 50%, 75%, 100%) */}
          <div>
            <div className="grid grid-cols-4 gap-1.5 mb-1.5">
              {[25, 50, 75, 100].map(pct => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleSelectPercentage(pct)}
                  className={`py-1 rounded-lg text-[10px] font-mono font-semibold transition-all border ${
                    percentSlider === pct
                      ? 'bg-slate-700 text-white border-slate-600'
                      : 'bg-[#181A20] text-slate-400 border-[#2B313A]/80 hover:text-white hover:bg-[#2B313A]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>

            {/* Slider */}
            <input
              type="range"
              min="0"
              max="100"
              value={percentSlider}
              onChange={(e) => handleSelectPercentage(Number(e.target.value))}
              className="w-full h-1 bg-[#1E2329] rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>

          {/* TOTAL INPUT */}
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold mb-1 block">
              Total (USDT)
            </label>
            <div className="relative flex items-center bg-[#181A20] border border-[#2B313A] focus-within:border-emerald-500 rounded-xl overflow-hidden">
              <input
                id="trade-total-input"
                type="number"
                step="any"
                value={totalInput}
                onChange={(e) => handleTotalChange(e.target.value)}
                className="w-full px-3 py-2 bg-transparent text-white font-mono text-xs focus:outline-none"
                placeholder="0.00"
              />
              <span className="pr-3 text-[10px] text-slate-400 font-mono font-semibold">
                {currentPair.quoteAsset}
              </span>
            </div>
          </div>

          {/* Fees & Execution Details */}
          <div className="pt-2 border-t border-[#1E2329] text-[10px] text-slate-500 font-mono space-y-1">
            <div className="flex justify-between">
              <span>Maker / Taker Fee:</span>
              <span className="text-slate-400">0.050% / 0.075%</span>
            </div>
            <div className="flex justify-between">
              <span>Estimated Trading Fee:</span>
              <span className="text-slate-400">
                ${totalInput ? (parseFloat(totalInput) * 0.00075).toFixed(4) : '0.0000'} USDT
              </span>
            </div>
          </div>

          {errorMessage && (
            <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] leading-tight">
              {errorMessage}
            </div>
          )}
        </div>

        {/* PRIMARY SUBMIT BUTTON */}
        <div className="pt-3">
          <button
            id="btn-execute-order"
            type="submit"
            className={`w-full py-3 rounded-xl font-extrabold text-xs transition-all shadow-lg active:scale-[0.99] flex items-center justify-center space-x-1.5 ${
              side === 'buy'
                ? 'bg-[#0ECB81] hover:bg-emerald-400 text-slate-950 shadow-emerald-500/10'
                : 'bg-[#F6465D] hover:bg-rose-500 text-white shadow-rose-500/10'
            }`}
          >
            <span>
              {side === 'buy' ? `Buy ${currentPair.baseAsset}` : `Sell ${currentPair.baseAsset}`}
            </span>
            <span className="text-[10px] opacity-80">
              ({orderType.toUpperCase()})
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
