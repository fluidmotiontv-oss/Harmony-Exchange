import React, { useState, useEffect, useCallback } from 'react';
import { INITIAL_MARKETPLACE } from './data';
import { 
  UserState, DataAsset, Transaction, RentalRecord, 
  ToastNotification, GoogleAdsMetrics 
} from './types';
import Marketplace from './components/Marketplace';
import Wallet from './components/Wallet';
import Vault from './components/Vault';
import PayPalCheckoutModal, { PayPalCheckoutProps } from './components/PayPalCheckoutModal';
import GoogleAdsModal from './components/GoogleAdsModal';
import KohaModal from './components/KohaModal';
import DeploymentModal from './components/DeploymentModal';
import TradingDashboard from './components/trading/TradingDashboard';
import { 
  Database, LayoutDashboard, Wallet as WalletIcon, ShieldCheck, 
  CheckCircle2, AlertCircle, Info, X, ChevronRight, Sparkles, 
  RefreshCw, TrendingUp, HeartHandshake, CreditCard, Coins, Server,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  getRentalCost, loadStoredUserState, saveStoredUserState, 
  resetStoredUserState, hmxToUsd, recordGoogleAdsConversion,
  TokenPack, PAYPAL_MERCHANT_EMAIL, DEFAULT_GOOGLE_ADS
} from './utils';

interface ActivePayPalCheckout {
  itemType: 'token_pack' | 'dataset_buy' | 'dataset_rent' | 'koha';
  title: string;
  description: string;
  usdAmount: number;
  hmxAmount?: number;
  dataset?: DataAsset;
  durationDays?: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'trading' | 'marketplace' | 'wallet' | 'vault'>('trading');
  const [assets] = useState<DataAsset[]>(INITIAL_MARKETPLACE);
  const [userState, setUserState] = useState<UserState>(() => loadStoredUserState());
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [, setTick] = useState(0); // Periodic tick to re-evaluate lease expirations

  // Modals for PayPal, Google Ads 3% Engine, Koha, and Dataset Deployment Suite
  const [activePayPalCheckout, setActivePayPalCheckout] = useState<ActivePayPalCheckout | null>(null);
  const [showGoogleAdsModal, setShowGoogleAdsModal] = useState(false);
  const [showKohaModal, setShowKohaModal] = useState(false);
  const [deploymentModalAsset, setDeploymentModalAsset] = useState<DataAsset | null>(null);

  const handleOpenDeploymentSuite = useCallback((asset?: DataAsset) => {
    setDeploymentModalAsset(asset || assets[0]);
  }, [assets]);

  // Persist user state to localStorage
  useEffect(() => {
    saveStoredUserState(userState);
  }, [userState]);

  // Periodic tick every 30s to keep countdowns accurate
  useEffect(() => {
    const timer = setInterval(() => {
      setTick(t => t + 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Keyboard navigation between tabs (1, 2, 3, 4)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (e.key === '1') setActiveTab('trading');
      if (e.key === '2') setActiveTab('marketplace');
      if (e.key === '3') setActiveTab('vault');
      if (e.key === '4') setActiveTab('wallet');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const addToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newToast: ToastNotification = { ...toast, id };
    setToasts(prev => [...prev.slice(-3), newToast]);

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // BUY DATASET WITH INTERNAL HMX BALANCE
  const handleBuy = (asset: DataAsset) => {
    if (userState.balance < asset.price) {
      addToast({
        type: 'error',
        title: 'Insufficient Balance',
        message: `You need ${asset.price} HMX to purchase this perpetual license. You currently have ${userState.balance} HMX.`,
        action: {
          label: 'Deposit in Wallet',
          onClick: () => setActiveTab('wallet')
        }
      });
      return;
    }

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'purchase',
      amount: asset.price,
      paymentMethod: 'hmx',
      assetId: asset.id,
      assetTitle: asset.title,
      timestamp: Date.now(),
      status: 'completed'
    };

    setUserState(prev => ({
      ...prev,
      balance: prev.balance - asset.price,
      ownedAssets: Array.from(new Set([...prev.ownedAssets, asset.id])),
      transactions: [newTx, ...prev.transactions]
    }));

    addToast({
      type: 'success',
      title: 'Perpetual License Minted',
      message: `"${asset.title}" is now permanently unlocked in your encrypted Vault.`,
      action: {
        label: 'Open Vault',
        onClick: () => setActiveTab('vault')
      }
    });
  };

  // RENT DATASET WITH INTERNAL HMX BALANCE
  const handleRent = (asset: DataAsset, durationDays: number) => {
    const baseRent = asset.rentPrice || Math.round(asset.price * 0.35);
    const cost = getRentalCost(baseRent, durationDays);

    if (userState.balance < cost) {
      addToast({
        type: 'error',
        title: 'Insufficient Balance',
        message: `You need ${cost} HMX to rent this dataset for ${durationDays} days. Available: ${userState.balance} HMX.`,
        action: {
          label: 'Buy HMX in Wallet',
          onClick: () => setActiveTab('wallet')
        }
      });
      return;
    }

    const durationMs = durationDays * 24 * 60 * 60 * 1000;
    const now = Date.now();

    setUserState(prev => {
      const existing = prev.rentedAssets.find(r => r.assetId === asset.id);
      const startFrom = (existing && existing.expiresAt > now) ? existing.expiresAt : now;
      const newExpiresAt = startFrom + durationMs;
      const updatedTotalDays = (existing && existing.expiresAt > now) ? existing.durationDays + durationDays : durationDays;

      const updatedRentedList: RentalRecord[] = existing
        ? prev.rentedAssets.map(r => r.assetId === asset.id ? { ...r, expiresAt: newExpiresAt, durationDays: updatedTotalDays } : r)
        : [...prev.rentedAssets, { assetId: asset.id, rentedAt: now, expiresAt: newExpiresAt, durationDays }];

      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        type: 'rental',
        amount: cost,
        paymentMethod: 'hmx',
        assetId: asset.id,
        assetTitle: asset.title,
        durationDays,
        timestamp: Date.now(),
        status: 'completed'
      };

      return {
        ...prev,
        balance: prev.balance - cost,
        rentedAssets: updatedRentedList,
        transactions: [newTx, ...prev.transactions]
      };
    });

    addToast({
      type: 'success',
      title: 'Data Lease Activated',
      message: `Granted ${durationDays} days of cryptographic decryption access for "${asset.title}".`,
      action: {
        label: 'View in Vault',
        onClick: () => setActiveTab('vault')
      }
    });
  };

  // REAL PAYPAL CHECKOUT DISPATCHERS
  const handleBuyWithPayPal = (asset: DataAsset) => {
    const usdAmount = hmxToUsd(asset.price);
    setActivePayPalCheckout({
      itemType: 'dataset_buy',
      title: `Perpetual License: ${asset.title}`,
      description: `Full cryptographic zero-knowledge perpetual license for "${asset.title}". Unrestricted decryption, ZK-SNARK verifier proof, and gasless delivery to your account.`,
      usdAmount,
      hmxAmount: asset.price,
      dataset: asset
    });
  };

  const handleRentWithPayPal = (asset: DataAsset, durationDays: number) => {
    const baseRent = asset.rentPrice || Math.round(asset.price * 0.35);
    const rentalCost = getRentalCost(baseRent, durationDays);
    const usdAmount = hmxToUsd(rentalCost);
    setActivePayPalCheckout({
      itemType: 'dataset_rent',
      title: `Data Lease (${durationDays} Days): ${asset.title}`,
      description: `Ephemeral decryption tokens for "${asset.title}" valid for ${durationDays} days. Includes 3% automated Google Ads allocation.`,
      usdAmount,
      hmxAmount: rentalCost,
      dataset: asset,
      durationDays
    });
  };

  const handleOpenPayPalPack = (pack: TokenPack) => {
    setActivePayPalCheckout({
      itemType: 'token_pack',
      title: `${pack.name} (${(pack.hmx + pack.bonusHmx).toLocaleString()} HMX)`,
      description: pack.description,
      usdAmount: pack.priceUsd,
      hmxAmount: pack.hmx + pack.bonusHmx
    });
  };

  const handleOpenCustomPayPal = (usdAmount: number, hmxAmount: number) => {
    setActivePayPalCheckout({
      itemType: 'token_pack',
      title: `Custom Liquidity: ${hmxAmount.toLocaleString()} HMX`,
      description: `Mint ${hmxAmount.toLocaleString()} HMX directly to your connected wallet via PayPal settlement.`,
      usdAmount,
      hmxAmount
    });
  };

  const handleDonatePayPal = (usdAmount: number, honoraryHmx: number) => {
    setActivePayPalCheckout({
      itemType: 'koha',
      title: `Koha Community Support ($${usdAmount.toFixed(2)} USD)`,
      description: `Voluntary Koha supporting open zero-knowledge verification compute and public planetary health data commons. Thank you for your reciprocity.`,
      usdAmount,
      hmxAmount: honoraryHmx
    });
  };

  // CAPTURE PAYPAL CHECKOUT SUCCESS & DISPATCH GOOGLE ADS 3% AUTOMATION
  const handlePayPalCheckoutSuccess = (orderId: string, payerEmail: string, usdAmount: number) => {
    if (!activePayPalCheckout) return;
    const { itemType, title, hmxAmount, dataset, durationDays } = activePayPalCheckout;

    // Trigger Google Ads 3% Revenue Automation
    const { updatedAds, adBudgetAllocated } = recordGoogleAdsConversion(
      userState.googleAds,
      orderId,
      usdAmount,
      title,
      itemType === 'token_pack' ? 'Token Liquidity' : 'Dataset Asset'
    );

    if (itemType === 'token_pack') {
      const tokensToAdd = hmxAmount || 0;
      const newTx: Transaction = {
        id: `tx-paypal-${Date.now()}`,
        type: 'deposit',
        amount: tokensToAdd,
        usdAmount,
        paymentMethod: 'paypal',
        paypalOrderId: orderId,
        adBudgetAllocated,
        assetTitle: title,
        payerEmail,
        timestamp: Date.now(),
        status: 'completed'
      };

      setUserState(prev => ({
        ...prev,
        balance: prev.balance + tokensToAdd,
        transactions: [newTx, ...prev.transactions],
        googleAds: updatedAds
      }));

      addToast({
        type: 'success',
        title: 'PayPal Payment Received',
        message: `+${tokensToAdd.toLocaleString()} HMX credited to your wallet (Order: ${orderId}). $${adBudgetAllocated.toFixed(2)} allocated to 3% Google Ads pool.`
      });
    } else if (itemType === 'dataset_buy' && dataset) {
      const newTx: Transaction = {
        id: `tx-paypal-${Date.now()}`,
        type: 'purchase',
        amount: dataset.price,
        usdAmount,
        paymentMethod: 'paypal',
        paypalOrderId: orderId,
        adBudgetAllocated,
        assetId: dataset.id,
        assetTitle: dataset.title,
        payerEmail,
        timestamp: Date.now(),
        status: 'completed'
      };

      setUserState(prev => ({
        ...prev,
        ownedAssets: Array.from(new Set([...prev.ownedAssets, dataset.id])),
        transactions: [newTx, ...prev.transactions],
        googleAds: updatedAds
      }));

      addToast({
        type: 'success',
        title: 'Perpetual License Unlocked via PayPal',
        message: `"${dataset.title}" unlocked! Order ${orderId}. $${adBudgetAllocated.toFixed(2)} USD routed to Google Ads optimization.`,
        action: {
          label: 'Open Vault',
          onClick: () => setActiveTab('vault')
        }
      });
    } else if (itemType === 'dataset_rent' && dataset && durationDays) {
      const durationMs = durationDays * 24 * 60 * 60 * 1000;
      const now = Date.now();

      setUserState(prev => {
        const existing = prev.rentedAssets.find(r => r.assetId === dataset.id);
        const startFrom = (existing && existing.expiresAt > now) ? existing.expiresAt : now;
        const newExpiresAt = startFrom + durationMs;
        const updatedTotalDays = (existing && existing.expiresAt > now) ? existing.durationDays + durationDays : durationDays;

        const updatedRentedList: RentalRecord[] = existing
          ? prev.rentedAssets.map(r => r.assetId === dataset.id ? { ...r, expiresAt: newExpiresAt, durationDays: updatedTotalDays } : r)
          : [...prev.rentedAssets, { assetId: dataset.id, rentedAt: now, expiresAt: newExpiresAt, durationDays }];

        const newTx: Transaction = {
          id: `tx-paypal-${Date.now()}`,
          type: 'rental',
          amount: hmxAmount || 0,
          usdAmount,
          paymentMethod: 'paypal',
          paypalOrderId: orderId,
          adBudgetAllocated,
          assetId: dataset.id,
          assetTitle: dataset.title,
          durationDays,
          payerEmail,
          timestamp: Date.now(),
          status: 'completed'
        };

        return {
          ...prev,
          rentedAssets: updatedRentedList,
          transactions: [newTx, ...prev.transactions],
          googleAds: updatedAds
        };
      });

      addToast({
        type: 'success',
        title: 'Lease Activated via PayPal',
        message: `${durationDays} days access granted for "${dataset.title}". $${adBudgetAllocated.toFixed(2)} routed to Google Ads.`,
        action: {
          label: 'View in Vault',
          onClick: () => setActiveTab('vault')
        }
      });
    } else if (itemType === 'koha') {
      const honoraryTokens = hmxAmount || 500;
      const newTx: Transaction = {
        id: `tx-koha-${Date.now()}`,
        type: 'koha',
        amount: honoraryTokens,
        usdAmount,
        paymentMethod: 'paypal',
        paypalOrderId: orderId,
        adBudgetAllocated,
        assetTitle: `Koha Support ($${usdAmount.toFixed(2)} USD)`,
        payerEmail,
        timestamp: Date.now(),
        status: 'completed'
      };

      setUserState(prev => ({
        ...prev,
        balance: prev.balance + honoraryTokens,
        transactions: [newTx, ...prev.transactions],
        googleAds: updatedAds
      }));

      addToast({
        type: 'success',
        title: 'Koha Received - Ngā Mihi Nui',
        message: `Thank you for your generous reciprocity. +${honoraryTokens.toLocaleString()} honorary HMX minted. $${adBudgetAllocated.toFixed(2)} allocated to community outreach.`
      });
    }
  };

  const handleTestGoogleAdsConversion = (usdValue: number, itemName: string) => {
    const dummyTxId = `TX-TEST-${Date.now().toString().slice(-6)}`;
    const { updatedAds, adBudgetAllocated } = recordGoogleAdsConversion(
      userState.googleAds,
      dummyTxId,
      usdValue,
      itemName,
      'Test Conversion'
    );
    setUserState(prev => ({
      ...prev,
      googleAds: updatedAds
    }));
    addToast({
      type: 'success',
      title: 'Google Ads Conversion Dispatched',
      message: `gtag purchase event sent for $${usdValue.toFixed(2)}. +$${adBudgetAllocated.toFixed(2)} allocated to 3% ad budget pool.`
    });
  };

  const handleDeposit = (amount: number) => {
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      type: 'deposit',
      amount: amount,
      paymentMethod: 'hmx',
      timestamp: Date.now(),
      status: 'completed'
    };

    setUserState(prev => ({
      ...prev,
      balance: prev.balance + amount,
      transactions: [newTx, ...prev.transactions]
    }));

    addToast({
      type: 'success',
      title: 'Tokens Deposited',
      message: `+${amount.toLocaleString()} HMX added to your account balance.`
    });
  };

  const handleToggleWishlist = (assetId: string) => {
    setUserState(prev => {
      const isWishlisted = prev.wishlistedAssets.includes(assetId);
      const updated = isWishlisted
        ? prev.wishlistedAssets.filter(id => id !== assetId)
        : [...prev.wishlistedAssets, assetId];

      const asset = assets.find(a => a.id === assetId);
      if (asset) {
        addToast({
          type: 'info',
          title: isWishlisted ? 'Removed from Wishlist' : 'Added to Wishlist',
          message: isWishlisted ? `"${asset.title}" removed.` : `"${asset.title}" saved to your wishlist.`
        });
      }

      return {
        ...prev,
        wishlistedAssets: updated
      };
    });
  };

  const handleResetDemoState = () => {
    const freshState = resetStoredUserState();
    setUserState(freshState);
    addToast({
      type: 'info',
      title: 'Demo Environment Reset',
      message: 'Account balance restored to 2,500 HMX and acquired licenses cleared.'
    });
  };

  const vaultActiveCount = userState.ownedAssets.length + userState.rentedAssets.filter(r => r.expiresAt > Date.now()).length;
  const currentAdBudget = userState.googleAds?.adBudgetAllocatedUsd || 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Toast Notification Container */}
      <div className="fixed top-5 right-5 z-50 flex flex-col space-y-2.5 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -15, scale: 0.95 }}
              className={`p-4 rounded-2xl border shadow-2xl backdrop-blur-xl pointer-events-auto flex items-start space-x-3 text-xs ${
                t.type === 'error'
                  ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
                  : t.type === 'success'
                  ? 'bg-slate-900/95 border-emerald-500/40 text-white'
                  : 'bg-slate-900/95 border-slate-700 text-slate-200'
              }`}
            >
              {t.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              ) : t.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              ) : (
                <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="font-bold text-white text-xs">{t.title}</p>
                <p className="text-slate-400 text-[11px] mt-0.5 leading-relaxed">{t.message}</p>
                {t.action && (
                  <button
                    onClick={() => {
                      t.action?.onClick();
                      removeToast(t.id);
                    }}
                    className="mt-2 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center"
                  >
                    <span>{t.action.label}</span>
                    <ChevronRight className="w-3 h-3 ml-0.5" />
                  </button>
                )}
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-slate-500 hover:text-white p-1"
                aria-label="Dismiss toast"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* View Switcher: Spot Trading vs Marketplace / Vault / Wallet */}
      {activeTab === 'trading' ? (
        <TradingDashboard activeTab={activeTab} onNavigateTab={setActiveTab} />
      ) : (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
          {/* Header */}
          <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
              {/* Logo & Platform Tag */}
              <div 
                onClick={() => setActiveTab('trading')}
                className="flex items-center space-x-3 cursor-pointer group"
                title="Go to Spot Trading"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                  <Database className="w-5 h-5 text-slate-950" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-base sm:text-lg font-bold text-white tracking-tight group-hover:text-emerald-300 transition-colors">Harmony Exchange</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hidden sm:inline-block">
                      zk-Rollup
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono hidden md:block">
                    Zero-Knowledge Data Protocol • PayPal Settlement
                  </span>
                </div>
              </div>

              {/* Navigation Bar & Growth Controls */}
              <div className="flex items-center space-x-3 sm:space-x-4">
                <nav className="hidden md:flex space-x-1">
                  {[
                    { id: 'trading', label: 'Spot Trading', icon: Activity, shortcut: '1' },
                    { id: 'marketplace', label: 'Marketplace', icon: LayoutDashboard, shortcut: '2' },
                    { id: 'vault', label: 'My Vault', icon: ShieldCheck, badge: vaultActiveCount > 0 ? vaultActiveCount : null, shortcut: '3' },
                    { id: 'wallet', label: 'Wallet', icon: WalletIcon, shortcut: '4' },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        id={`nav-link-${tab.id}`}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center transition-all ${
                          isActive
                            ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                        }`}
                      >
                        <Icon className="w-4 h-4 mr-2" />
                        {tab.label}
                        {tab.badge !== null && tab.badge !== undefined && (
                          <span className="ml-2 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            {tab.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                <div className="h-6 w-px bg-slate-800 hidden md:block" />

                {/* Dataset Deployment Suite Header Button */}
                <button
                  id="header-deployment-suite-btn"
                  onClick={() => handleOpenDeploymentSuite(assets[0])}
                  title="Open Production Dataset Deployment Suite & Exporters"
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-sm"
                >
                  <Server className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden xl:inline">Deploy Suite</span>
                  <span className="xl:hidden">Deploy</span>
                </button>

                {/* Google Ads 3% Engine Header Button */}
                <button
                  id="header-google-ads-btn"
                  onClick={() => setShowGoogleAdsModal(true)}
                  title="Google Ads 3% Optimization Automation"
                  className="px-2.5 py-1.5 rounded-xl bg-purple-950/30 hover:bg-purple-900/40 border border-purple-500/30 text-purple-300 text-xs font-medium flex items-center space-x-1.5 transition-all shadow-sm"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                  <span className="hidden lg:inline">3% Ads:</span>
                  <span className="font-mono font-bold">${currentAdBudget.toFixed(2)}</span>
                </button>

                {/* Koha / Donations Header Link */}
                <button
                  id="header-koha-btn"
                  onClick={() => setShowKohaModal(true)}
                  title="Koha & Support Link (fluidmotiontv@gmail.com)"
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-xs font-medium flex items-center space-x-1.5 transition-all"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Koha</span>
                </button>

                {/* Quick Balance Display & Wallet Shortcut */}
                <div className="flex items-center space-x-2">
                  <div 
                    id="header-balance-indicator"
                    onClick={() => setActiveTab('wallet')}
                    className="text-right cursor-pointer group"
                    title="View Wallet details"
                  >
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold group-hover:text-slate-400 transition-colors">
                      Balance
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-emerald-400 group-hover:text-emerald-300 transition-colors font-mono">
                      {userState.balance.toLocaleString()} HMX
                    </p>
                  </div>

                  <button 
                    id="header-wallet-btn"
                    onClick={() => setActiveTab('wallet')} 
                    className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-white hover:border-slate-700 transition-all relative"
                    aria-label="Open Wallet"
                  >
                    <WalletIcon className="w-4 h-4" />
                    {(userState.ownedAssets.length > 0 || userState.rentedAssets.length > 0) && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Navigation */}
            <div className="md:hidden border-t border-slate-800/80 bg-slate-950 flex justify-around px-4 py-2">
              {[
                { id: 'trading', label: 'Trade', icon: Activity },
                { id: 'marketplace', label: 'Market', icon: LayoutDashboard },
                { id: 'vault', label: 'Vault', icon: ShieldCheck, badge: vaultActiveCount > 0 ? vaultActiveCount : null },
                { id: 'wallet', label: 'Wallet', icon: WalletIcon },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`mobile-nav-${tab.id}`}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex flex-col items-center p-2 rounded-lg text-[11px] font-semibold transition-colors relative ${
                      isActive ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-1" />
                    {tab.label}
                    {tab.badge && (
                      <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
            <AnimatePresence mode="wait">
              {activeTab === 'marketplace' && (
                <motion.div
                  key="marketplace"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                >
                  <Marketplace 
                    assets={assets} 
                    ownedAssets={userState.ownedAssets} 
                    rentedAssets={userState.rentedAssets}
                    wishlistedAssets={userState.wishlistedAssets}
                    onBuy={handleBuy} 
                    onRent={handleRent}
                    onBuyWithPayPal={handleBuyWithPayPal}
                    onRentWithPayPal={handleRentWithPayPal}
                    onToggleWishlist={handleToggleWishlist}
                    onOpenDeploymentSuite={handleOpenDeploymentSuite}
                  />
                </motion.div>
              )}

              {activeTab === 'vault' && (
                <motion.div
                  key="vault"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                >
                  <Vault 
                    assets={assets} 
                    ownedAssetIds={userState.ownedAssets} 
                    rentedAssets={userState.rentedAssets}
                    onRent={handleRent}
                    onBuy={handleBuy}
                    onOpenDeploymentSuite={handleOpenDeploymentSuite}
                  />
                </motion.div>
              )}

              {activeTab === 'wallet' && (
                <motion.div
                  key="wallet"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                >
                  <Wallet 
                    userState={userState} 
                    onDeposit={handleDeposit} 
                    onReset={handleResetDemoState}
                    onOpenPayPalPack={handleOpenPayPalPack}
                    onOpenCustomPayPal={handleOpenCustomPayPal}
                    onOpenKoha={() => setShowKohaModal(true)}
                    onOpenGoogleAds={() => setShowGoogleAdsModal(true)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      )}

      {/* Global Modals */}
      <AnimatePresence>
        {/* Real PayPal Checkout Modal */}
        {activePayPalCheckout && (
          <PayPalCheckoutModal
            itemType={activePayPalCheckout.itemType}
            title={activePayPalCheckout.title}
            description={activePayPalCheckout.description}
            usdAmount={activePayPalCheckout.usdAmount}
            hmxAmount={activePayPalCheckout.hmxAmount}
            dataset={activePayPalCheckout.dataset}
            durationDays={activePayPalCheckout.durationDays}
            onSuccess={handlePayPalCheckoutSuccess}
            onClose={() => setActivePayPalCheckout(null)}
          />
        )}

        {/* Google Ads 3% Optimization Hub Modal */}
        {showGoogleAdsModal && (
          <GoogleAdsModal
            metrics={userState.googleAds || DEFAULT_GOOGLE_ADS}
            onTestConversion={handleTestGoogleAdsConversion}
            onClose={() => setShowGoogleAdsModal(false)}
          />
        )}

        {/* Koha Support Modal */}
        {showKohaModal && (
          <KohaModal
            onDonatePayPal={handleDonatePayPal}
            onClose={() => setShowKohaModal(false)}
          />
        )}

        {/* Production Dataset Deployment Suite Modal */}
        {deploymentModalAsset && (
          <DeploymentModal
            isOpen={true}
            asset={deploymentModalAsset}
            assets={assets}
            onClose={() => setDeploymentModalAsset(null)}
          />
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 bg-slate-950 py-6 text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <span className="font-semibold text-slate-400">Harmony Exchange</span>
            <span>•</span>
            <span>Zero-Knowledge Data Protocol v2.5</span>
            <span>•</span>
            <span className="text-emerald-400 flex items-center">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5" />
              PayPal & 3% Google Ads Automated
            </span>
          </div>

          <div className="flex items-center space-x-4 font-mono text-[11px]">
            <span>Merchant: {PAYPAL_MERCHANT_EMAIL}</span>
            <span>•</span>
            <span>Consensus: zk-SNARK Merkle</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
