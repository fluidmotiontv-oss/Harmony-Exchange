import React, { useState, useEffect, useMemo } from 'react';
import { DataAsset, RentalRecord } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, Download, Fingerprint, LockKeyhole, Terminal, 
  Clock, KeyRound, AlertTriangle, CheckCircle2, X, RefreshCw, 
  Search, HardDrive, FileJson, Check, ExternalLink, ShieldAlert,
  Server, FileSpreadsheet, Sparkles
} from 'lucide-react';
import { formatTimeRemaining, getRentalCost } from '../utils';
import { 
  buildDeploymentPackage, 
  generateDeploymentRecords, 
  convertRecordsToCsv, 
  triggerDownload 
} from '../datasetGenerator';

export default function Vault({
  assets,
  ownedAssetIds,
  rentedAssets,
  onRent,
  onBuy,
  onOpenDeploymentSuite
}: {
  assets: DataAsset[];
  ownedAssetIds: string[];
  rentedAssets: RentalRecord[];
  onRent: (asset: DataAsset, durationDays: number) => void;
  onBuy: (asset: DataAsset) => void;
  onOpenDeploymentSuite?: (asset: DataAsset) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'permanent' | 'rented' | 'expired'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZkAsset, setSelectedZkAsset] = useState<DataAsset | null>(null);
  const [verifyingZk, setVerifyingZk] = useState(false);
  const [zkVerified, setZkVerified] = useState(false);
  const [renewingAsset, setRenewingAsset] = useState<DataAsset | null>(null);
  const [renewDuration, setRenewDuration] = useState<number>(30);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Group and categorize user accessible assets
  const accessibleAssets = useMemo(() => {
    return assets.filter(a => {
      const isOwned = ownedAssetIds.includes(a.id);
      const rental = rentedAssets.find(r => r.assetId === a.id);
      return isOwned || !!rental;
    });
  }, [assets, ownedAssetIds, rentedAssets]);

  const permanentCount = assets.filter(a => ownedAssetIds.includes(a.id)).length;
  const activeRentalsCount = rentedAssets.filter(r => r.expiresAt > Date.now() && !ownedAssetIds.includes(r.assetId)).length;
  const expiredRentalsCount = rentedAssets.filter(r => r.expiresAt <= Date.now() && !ownedAssetIds.includes(r.assetId)).length;

  const filteredAssets = useMemo(() => {
    return accessibleAssets.filter(asset => {
      const isOwned = ownedAssetIds.includes(asset.id);
      const rental = rentedAssets.find(r => r.assetId === asset.id);
      const isRentalActiveNow = rental && rental.expiresAt > Date.now();
      const isRentalExpired = rental && rental.expiresAt <= Date.now() && !isOwned;

      if (filter === 'permanent' && !isOwned) return false;
      if (filter === 'rented' && (isOwned || !isRentalActiveNow)) return false;
      if (filter === 'expired' && !isRentalExpired) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          asset.title.toLowerCase().includes(q) ||
          asset.category.toLowerCase().includes(q) ||
          asset.provider.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [accessibleAssets, ownedAssetIds, rentedAssets, filter, searchQuery]);

  // Handle ESC key for modal dismissal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedZkAsset(null);
        setRenewingAsset(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleVerifyZk = (asset: DataAsset) => {
    setSelectedZkAsset(asset);
    setVerifyingZk(true);
    setZkVerified(false);
    setTimeout(() => {
      setVerifyingZk(false);
      setZkVerified(true);
    }, 1100);
  };

  const handleDownload = (asset: DataAsset, isExpired: boolean, format: 'json' | 'csv' = 'json') => {
    if (isExpired) {
      setToastMessage({
        text: `Cannot download "${asset.title}". Cryptographic lease expired. Please renew access.`,
        type: 'error'
      });
      setTimeout(() => setToastMessage(null), 4000);
      return;
    }

    if (format === 'csv') {
      const records = generateDeploymentRecords(asset, 50);
      const csv = convertRecordsToCsv(records);
      triggerDownload(csv, `${asset.id}-production-records.csv`, 'text/csv;charset=utf-8;');
      setToastMessage({
        text: `Production CSV for "${asset.title}" (50 records) exported successfully.`,
        type: 'success'
      });
    } else {
      const pkg = buildDeploymentPackage(asset, 50);
      triggerDownload(JSON.stringify(pkg, null, 2), `${asset.id}-deployment-package-v2.5.json`, 'application/json');
      setToastMessage({
        text: `Production deployment package for "${asset.title}" exported successfully.`,
        type: 'success'
      });
    }

    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleExportAllVault = () => {
    const activeAssets = accessibleAssets.filter(asset => {
      const isOwned = ownedAssetIds.includes(asset.id);
      const rental = rentedAssets.find(r => r.assetId === asset.id);
      return isOwned || (rental && rental.expiresAt > Date.now());
    });

    if (activeAssets.length === 0) {
      setToastMessage({
        text: 'No active datasets in vault to export.',
        type: 'error'
      });
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    const suite = {
      title: 'Harmony Exchange - User Vault Deployment Suite',
      exportedAt: new Date().toISOString(),
      platformVersion: 'v2.5.0-prod',
      activeDatasetsCount: activeAssets.length,
      datasets: activeAssets.map(a => buildDeploymentPackage(a, 25))
    };

    triggerDownload(JSON.stringify(suite, null, 2), 'harmony-exchange-vault-deployment-suite.json', 'application/json');
    setToastMessage({
      text: `Exported ${activeAssets.length} active datasets to deployment suite.`,
      type: 'success'
    });
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 text-xs sm:text-sm font-semibold border backdrop-blur-md ${
              toastMessage.type === 'error'
                ? 'bg-rose-950/90 text-rose-200 border-rose-500/50'
                : 'bg-slate-900/95 text-white border-emerald-500/50'
            }`}
          >
            {toastMessage.type === 'error' ? (
              <ShieldAlert className="w-5 h-5 text-rose-400 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Decentralized Data Vault</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Encrypted Keyrings
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Access verified datasets, monitor lease expiration countdowns, test zero-knowledge SNARK circuits, and download decrypted packages.
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20 flex items-center">
            <ShieldCheck className="w-4 h-4 mr-1.5" />
            ZK Verified
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-slate-300 text-xs font-mono border border-slate-800">
            {accessibleAssets.length} Active Grants
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            id="vault-filter-all"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              filter === 'all'
                ? 'bg-slate-800 text-white shadow border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Access ({accessibleAssets.length})
          </button>
          <button
            id="vault-filter-permanent"
            onClick={() => setFilter('permanent')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center whitespace-nowrap ${
              filter === 'permanent'
                ? 'bg-slate-800 text-white shadow border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LockKeyhole className="w-3 h-3 mr-1 text-emerald-400" />
            Perpetual ({permanentCount})
          </button>
          <button
            id="vault-filter-rented"
            onClick={() => setFilter('rented')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center whitespace-nowrap ${
              filter === 'rented'
                ? 'bg-slate-800 text-white shadow border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-3 h-3 mr-1 text-amber-400" />
            Active Leases ({activeRentalsCount})
          </button>
          {expiredRentalsCount > 0 && (
            <button
              id="vault-filter-expired"
              onClick={() => setFilter('expired')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center whitespace-nowrap ${
                filter === 'expired'
                  ? 'bg-slate-800 text-white shadow border border-rose-500/30'
                  : 'text-rose-400 hover:text-rose-300'
              }`}
            >
              <AlertTriangle className="w-3 h-3 mr-1 text-rose-400" />
              Expired ({expiredRentalsCount})
            </button>
          )}
        </div>

        {/* Vault Search and Export All */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          {accessibleAssets.length > 0 && (
            <button
              onClick={handleExportAllVault}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition whitespace-nowrap"
              title="Export complete deployment suite for all active vault datasets"
            >
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export Suite ({accessibleAssets.length})</span>
            </button>
          )}

          {accessibleAssets.length > 1 && (
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="vault-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter vault assets..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  id="vault-clear-search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Asset List or Empty State */}
      {filteredAssets.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-slate-900 border border-slate-800 border-dashed rounded-3xl p-12 text-center my-6"
        >
          <div className="w-16 h-16 bg-slate-950 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-800 shadow-inner">
            <LockKeyhole className="w-8 h-8 text-slate-600" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">
            {filter === 'all' ? 'Your Cryptographic Vault is Empty' : `No ${filter} data assets found`}
          </h3>
          <p className="text-slate-400 text-xs max-w-md mx-auto leading-relaxed mb-6">
            {filter === 'all'
              ? 'Acquire perpetual data copies or rent ephemeral zero-knowledge leases from the Data Marketplace to populate your vault.'
              : `You do not have any datasets matching the "${filter}" filter criteria.`}
          </p>
          {filter !== 'all' && (
            <button
              id="vault-reset-filter-btn"
              onClick={() => { setFilter('all'); setSearchQuery(''); }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl border border-slate-700 transition-all"
            >
              Show All Vault Grants
            </button>
          )}
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredAssets.map((asset, i) => {
            const isOwned = ownedAssetIds.includes(asset.id);
            const rental = rentedAssets.find(r => r.assetId === asset.id);
            const isRentalActive = rental && rental.expiresAt > Date.now();
            const isExpired = rental && rental.expiresAt <= Date.now() && !isOwned;
            const remaining = rental ? formatTimeRemaining(rental.expiresAt) : null;

            // Calculate progress percentage for lease
            let leaseProgressPercent = 100;
            if (rental && !isOwned) {
              const totalDurationMs = rental.durationDays * 24 * 60 * 60 * 1000;
              const elapsedMs = Date.now() - rental.rentedAt;
              leaseProgressPercent = Math.max(0, Math.min(100, Math.round(((totalDurationMs - elapsedMs) / totalDurationMs) * 100)));
            }

            return (
              <motion.div
                id={`vault-item-${asset.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                key={asset.id}
                className={`bg-slate-900 border rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 transition-all ${
                  isExpired 
                    ? 'border-rose-500/30 bg-rose-950/10' 
                    : isOwned 
                    ? 'border-slate-800 hover:border-emerald-500/40' 
                    : 'border-amber-500/25 bg-slate-900 hover:border-amber-500/45'
                }`}
              >
                <div className="flex-1 w-full">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h3 className="text-base font-bold text-white">{asset.title}</h3>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                      {asset.category}
                    </span>

                    {/* Status Badge */}
                    {isOwned ? (
                      <span className="inline-flex items-center text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                        <LockKeyhole className="w-3 h-3 mr-1 text-emerald-400" />
                        Perpetual License
                      </span>
                    ) : isRentalActive ? (
                      <span className="inline-flex items-center text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        <Clock className="w-3 h-3 mr-1 text-amber-400" />
                        Active Lease • {remaining?.text}
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        <AlertTriangle className="w-3 h-3 mr-1 text-rose-400" />
                        Lease Expired
                      </span>
                    )}
                  </div>

                  <p className="text-slate-400 text-xs line-clamp-2 mb-3 leading-relaxed max-w-3xl">
                    {asset.description}
                  </p>

                  {/* Lease Expiration Bar if Rented */}
                  {!isOwned && rental && (
                    <div className="mb-3 max-w-md bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-400 flex items-center">
                          <Clock className="w-3 h-3 mr-1 text-amber-400" />
                          {isExpired ? 'Expired on' : 'Expires'}:
                          <span className="text-slate-200 ml-1 font-mono">
                            {new Date(rental.expiresAt).toLocaleDateString()}
                          </span>
                        </span>
                        <span className={`font-mono font-semibold ${isExpired ? 'text-rose-400' : 'text-amber-400'}`}>
                          {remaining?.text}
                        </span>
                      </div>
                      <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${isExpired ? 'bg-rose-500' : 'bg-amber-400'}`}
                          style={{ width: `${leaseProgressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-mono">
                    <span className="flex items-center bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      <Fingerprint className="w-3 h-3 mr-1 text-emerald-500" />
                      Provider: {asset.provider}
                    </span>
                    <span className="flex items-center bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      <HardDrive className="w-3 h-3 mr-1 text-slate-400" />
                      Size: {asset.size}
                    </span>
                    {asset.zkProofSummary && (
                      <span className="flex items-center bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-400">
                        Circuit: {asset.zkProofSummary.circuit.split(' ')[0]}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-start lg:justify-end">
                  {!isOwned && (
                    <>
                      <button
                        id={`vault-renew-btn-${asset.id}`}
                        onClick={() => setRenewingAsset(asset)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-amber-300 text-xs font-semibold rounded-xl transition-colors flex items-center border border-amber-500/30"
                      >
                        <RefreshCw className="w-3 h-3 mr-1 text-amber-400" />
                        {isExpired ? 'Renew Lease' : 'Extend'}
                      </button>
                      <button
                        id={`vault-upgrade-btn-${asset.id}`}
                        onClick={() => onBuy(asset)}
                        className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-xl transition-colors flex items-center border border-emerald-500/30"
                      >
                        <KeyRound className="w-3 h-3 mr-1 text-emerald-400" />
                        Buy Perpetual
                      </button>
                    </>
                  )}

                  {onOpenDeploymentSuite && !isExpired && (
                    <button
                      id={`vault-deploy-btn-${asset.id}`}
                      onClick={() => onOpenDeploymentSuite(asset)}
                      className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 text-xs font-semibold rounded-xl transition-colors flex items-center border border-indigo-500/30"
                      title="Open interactive Deployment Suite and Data Generator"
                    >
                      <Server className="w-3.5 h-3.5 mr-1 text-indigo-400" />
                      Deploy Suite
                    </button>
                  )}

                  <button
                    id={`vault-verify-btn-${asset.id}`}
                    onClick={() => handleVerifyZk(asset)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-xl transition-colors flex items-center border border-slate-700"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                    Verify ZKP
                  </button>

                  <button
                    id={`vault-csv-btn-${asset.id}`}
                    onClick={() => handleDownload(asset, !!isExpired, 'csv')}
                    disabled={isExpired}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-colors flex items-center border ${
                      isExpired
                        ? 'bg-slate-800/50 text-slate-600 border-slate-800 cursor-not-allowed'
                        : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-slate-700'
                    }`}
                    title="Export production-ready CSV"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-cyan-400" />
                    CSV
                  </button>

                  <button
                    id={`vault-download-btn-${asset.id}`}
                    onClick={() => handleDownload(asset, !!isExpired, 'json')}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center ${
                      isExpired
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                    }`}
                    title="Download complete JSON deployment suite"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" />
                    JSON Suite
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Renew / Extend Lease Modal */}
      <AnimatePresence>
        {renewingAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRenewingAsset(null)}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div
              id="renew-modal-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Extend Dataset Lease</h3>
                    <p className="text-xs text-slate-400">{renewingAsset.title}</p>
                  </div>
                </div>
                <button
                  id="close-renew-modal-btn"
                  onClick={() => setRenewingAsset(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Select Additional Duration
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { days: 7, label: '+7 Days', discount: null },
                    { days: 30, label: '+30 Days', discount: null },
                    { days: 90, label: '+90 Days', discount: '17% Off' },
                  ].map(opt => {
                    const baseRent = renewingAsset.rentPrice || Math.round(renewingAsset.price * 0.35);
                    const cost = getRentalCost(baseRent, opt.days);
                    const isSelected = renewDuration === opt.days;
                    return (
                      <button
                        key={opt.days}
                        id={`renew-duration-opt-${opt.days}`}
                        type="button"
                        onClick={() => setRenewDuration(opt.days)}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-white ring-1 ring-amber-500/40'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-xs font-bold block">{opt.label}</span>
                        <span className="text-sm font-bold text-amber-400 block mt-1">{cost} HMX</span>
                        {opt.discount && (
                          <span className="text-[9px] text-emerald-400 font-medium block mt-0.5">{opt.discount}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase block font-semibold">Total Extension Fee</span>
                  <span className="text-xl font-bold text-amber-400">
                    {getRentalCost(renewingAsset.rentPrice || Math.round(renewingAsset.price * 0.35), renewDuration)} HMX
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    id="cancel-renew-btn"
                    onClick={() => setRenewingAsset(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    id="confirm-renew-btn"
                    onClick={() => {
                      onRent(renewingAsset, renewDuration);
                      setRenewingAsset(null);
                    }}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-lg transition-all"
                  >
                    Confirm Lease Extension
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Zero-Knowledge Proof Modal */}
      <AnimatePresence>
        {selectedZkAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedZkAsset(null)}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div
              id="zkp-verifier-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">ZKP Circuit Verification</h3>
                    <p className="text-xs text-slate-400">{selectedZkAsset.title}</p>
                  </div>
                </div>
                <button
                  id="close-zkp-modal-btn"
                  onClick={() => setSelectedZkAsset(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {verifyingZk ? (
                  <div className="py-8 text-center space-y-3">
                    <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin mx-auto" />
                    <p className="text-sm font-semibold text-white">Running zk-SNARK Verifier...</p>
                    <p className="text-xs text-slate-400">Computing Merkle tree constraints and checking zero-knowledge proof validity</p>
                  </div>
                ) : zkVerified ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center space-x-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-emerald-300">Proof Cryptographically Valid</p>
                        <p className="text-xs text-emerald-400/80">Mathematical constraints satisfied with zero plaintext data disclosure.</p>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 font-mono text-xs text-slate-400">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Circuit Architecture:</span>
                        <span className="text-slate-200">{selectedZkAsset.zkProofSummary?.circuit || 'BN254 Groth16 DataSNARK'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Verification Time:</span>
                        <span className="text-emerald-400 font-semibold">{selectedZkAsset.zkProofSummary?.proofTime || '11.4 ms'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">SNARK Constraints:</span>
                        <span className="text-slate-200">{(selectedZkAsset.zkProofSummary?.constraints || 142880).toLocaleString()} gates</span>
                      </div>
                      <div className="flex justify-between truncate">
                        <span className="text-slate-500">Merkle Root:</span>
                        <span className="text-slate-300 truncate max-w-[200px]">
                          {selectedZkAsset.zkProofSummary?.merkleRootHash || '0x4f8a...92de1c'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Provider Signer:</span>
                        <span className="text-emerald-400">{selectedZkAsset.provider}</span>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-end">
                <button
                  id="dismiss-zkp-dialog-btn"
                  onClick={() => setSelectedZkAsset(null)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl"
                >
                  Close Verifier
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
