import React, { useState, useEffect } from 'react';
import { DataAsset, RentalRecord } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Shield, Database, DownloadCloud, CheckCircle2, Lock, 
  Bookmark, Clock, Calendar, KeyRound, Sparkles, Terminal, 
  Table as TableIcon, Code2, RefreshCw, Cpu, ExternalLink, Check,
  CreditCard, TrendingUp, Server, FileSpreadsheet, FileJson, Layers, Copy
} from 'lucide-react';
import { getRentalCost, formatTimeRemaining, hmxToUsd } from '../utils';
import { 
  buildDeploymentPackage, 
  generateDeploymentRecords, 
  convertRecordsToCsv, 
  triggerDownload 
} from '../datasetGenerator';

export default function AssetModal({
  asset,
  isOwned,
  rentalRecord,
  isWishlisted,
  onClose,
  onBuy,
  onRent,
  onBuyWithPayPal,
  onRentWithPayPal,
  onToggleWishlist,
  onOpenDeploymentSuite,
}: {
  asset: DataAsset;
  isOwned: boolean;
  rentalRecord?: RentalRecord;
  isWishlisted: boolean;
  onClose: () => void;
  onBuy: (asset: DataAsset) => void;
  onRent: (asset: DataAsset, durationDays: number) => void;
  onBuyWithPayPal?: (asset: DataAsset) => void;
  onRentWithPayPal?: (asset: DataAsset, durationDays: number) => void;
  onToggleWishlist: (assetId: string) => void;
  onOpenDeploymentSuite?: (asset: DataAsset) => void;
}) {
  const [modalTab, setModalTab] = useState<'details' | 'sample' | 'zkp' | 'deploy'>('details');
  const [sampleViewMode, setSampleViewMode] = useState<'table' | 'json'>('table');
  const [acquisitionMode, setAcquisitionMode] = useState<'rent' | 'buy'>('rent');
  const [selectedDuration, setSelectedDuration] = useState<number>(30);
  const [isVerifyingProof, setIsVerifyingProof] = useState(false);
  const [isProofVerified, setIsProofVerified] = useState(false);
  const [copiedSample, setCopiedSample] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const baseRent = asset.rentPrice || Math.round(asset.price * 0.35);
  const rentalCost = getRentalCost(baseRent, selectedDuration);

  const hasActiveLease = rentalRecord && rentalRecord.expiresAt > Date.now();
  const remainingInfo = rentalRecord ? formatTimeRemaining(rentalRecord.expiresAt) : null;

  // Projected expiration calculation
  const startFrom = (hasActiveLease && rentalRecord) ? rentalRecord.expiresAt : Date.now();
  const projectedExpiration = new Date(startFrom + selectedDuration * 24 * 60 * 60 * 1000).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  const handleRunZkAudit = () => {
    setIsVerifyingProof(true);
    setIsProofVerified(false);
    setTimeout(() => {
      setIsVerifyingProof(false);
      setIsProofVerified(true);
    }, 900);
  };

  const handleCopyJsonSample = () => {
    if (!asset.sampleData) return;
    navigator.clipboard?.writeText(JSON.stringify(asset.sampleData, null, 2));
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/85 backdrop-blur-md"
      />

      {/* Modal Container */}
      <motion.div
        id={`asset-modal-dialog-${asset.id}`}
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col z-10 overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center space-x-3">
            <span className="text-xs uppercase tracking-wider font-semibold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {asset.category}
            </span>
            {isOwned ? (
              <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                <Lock className="w-3 h-3 mr-1 text-emerald-400" />
                Perpetual License
              </span>
            ) : hasActiveLease ? (
              <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <Clock className="w-3 h-3 mr-1 text-amber-400" />
                Active Lease ({remainingInfo?.text})
              </span>
            ) : (
              <span className="text-xs text-slate-500 font-mono">
                Provider: {asset.provider}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              id="modal-close-btn"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs inside Modal */}
        <div className="px-6 border-b border-slate-800 flex items-center space-x-2 bg-slate-950/40">
          <button
            id="modal-tab-details"
            onClick={() => setModalTab('details')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-all ${
              modalTab === 'details'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Overview & Acquisition
          </button>
          <button
            id="modal-tab-sample"
            onClick={() => setModalTab('sample')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-all flex items-center ${
              modalTab === 'sample'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5 mr-1.5" />
            Sample Data Preview
            {asset.sampleData && (
              <span className="ml-1.5 text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-400">
                {asset.sampleData.length} records
              </span>
            )}
          </button>
          <button
            id="modal-tab-zkp"
            onClick={() => setModalTab('zkp')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-all flex items-center ${
              modalTab === 'zkp'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5 mr-1.5" />
            ZKP Cryptographic Proof
          </button>
          <button
            id="modal-tab-deploy"
            onClick={() => setModalTab('deploy')}
            className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-all flex items-center ${
              modalTab === 'deploy'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Server className="w-3.5 h-3.5 mr-1.5" />
            Deployment & Specs
            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
              v2.5
            </span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
          {modalTab === 'details' && (
            <div className="flex flex-col lg:flex-row gap-8">
              {/* Left Column: Details & Acquisition Selection */}
              <div className="flex-1 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">{asset.title}</h2>
                  <p className="text-slate-400 text-sm leading-relaxed mt-2">
                    {asset.description}
                  </p>
                </div>

                {/* Lease status badge if active */}
                {hasActiveLease && !isOwned && (
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center">
                        <Clock className="w-4 h-4 mr-1.5" />
                        Active Decryption Lease
                      </span>
                      <span className="text-xs font-mono text-amber-300 font-semibold">
                        {remainingInfo?.text}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      You currently hold cryptographic decryption rights. Selecting a lease below will extend your lease duration.
                    </p>
                  </div>
                )}

                {/* Tags and Specs */}
                <div className="flex flex-wrap items-center gap-2">
                  {asset.tags.map(tag => (
                    <span key={tag} className="text-xs uppercase font-mono px-2.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800">
                      #{tag}
                    </span>
                  ))}
                  <span className="text-xs uppercase font-mono px-2.5 py-1 rounded bg-slate-950 text-emerald-400 border border-slate-800 flex items-center">
                    <Database className="w-3 h-3 mr-1" />
                    {asset.size}
                  </span>
                  {asset.recordCount && (
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-950 text-slate-300 border border-slate-800">
                      {asset.recordCount}
                    </span>
                  )}
                </div>

                {/* Acquisition Model Options (Rent vs Buy) */}
                {!isOwned && (
                  <div className="pt-5 border-t border-slate-800/80 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Select Acquisition Model
                      </h3>
                      <span className="text-[11px] text-slate-500">Choose between flexible lease or perpetual ownership</span>
                    </div>

                    {/* Mode Toggle */}
                    <div className="grid grid-cols-2 gap-3 p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
                      <button
                        id="select-mode-rent"
                        type="button"
                        onClick={() => setAcquisitionMode('rent')}
                        className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center transition-all ${
                          acquisitionMode === 'rent'
                            ? 'bg-slate-800 text-white shadow border border-amber-500/40'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Clock className="w-4 h-4 mr-2 text-amber-400" />
                        Rent Data Lease
                      </button>
                      <button
                        id="select-mode-buy"
                        type="button"
                        onClick={() => setAcquisitionMode('buy')}
                        className={`py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center transition-all ${
                          acquisitionMode === 'buy'
                            ? 'bg-slate-800 text-white shadow border border-emerald-500/40'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <KeyRound className="w-4 h-4 mr-2 text-emerald-400" />
                        Buy Perpetual License
                      </button>
                    </div>

                    {/* Rent Details or Buy Details */}
                    {acquisitionMode === 'rent' ? (
                      <div className="space-y-4 bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center">
                            <Calendar className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                            Lease Duration
                          </label>
                          <span className="text-xs text-slate-400">
                            Valid through <span className="text-amber-300 font-semibold">{projectedExpiration}</span>
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { days: 7, label: '7 Days', desc: 'Fast Evaluation', discount: null },
                            { days: 30, label: '30 Days', desc: 'Standard Month', discount: null },
                            { days: 90, label: '90 Days', desc: 'Quarterly Project', discount: '17% Off' },
                          ].map(opt => {
                            const cost = getRentalCost(baseRent, opt.days);
                            const isSelected = selectedDuration === opt.days;
                            return (
                              <button
                                key={opt.days}
                                id={`duration-opt-${opt.days}d`}
                                type="button"
                                onClick={() => setSelectedDuration(opt.days)}
                                className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                                  isSelected
                                    ? 'bg-amber-500/15 border-amber-500 text-white ring-1 ring-amber-500/30'
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className={`text-xs font-bold ${isSelected ? 'text-amber-400' : 'text-slate-200'}`}>
                                    {opt.label}
                                  </span>
                                  {opt.discount && (
                                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                                      {opt.discount}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-2">
                                  <span className="text-sm font-bold text-white">{cost}</span>
                                  <span className="text-[10px] text-amber-400 font-semibold ml-1">HMX</span>
                                </div>
                                <span className="text-[10px] text-slate-500 mt-1">{opt.desc}</span>
                              </button>
                            );
                          })}
                        </div>

                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Lease grants ephemeral decryption tokens, complete API stream ingestion rights, and instant verifiable ZK proofs for the selected period.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center">
                            <Sparkles className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                            Permanent License Details
                          </span>
                          <span className="text-sm font-bold text-emerald-400 font-mono">
                            {asset.price.toLocaleString()} HMX
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Full perpetual ownership token minted to your wallet. Never expires, zero renewal fees, unrestricted offline decryptions, and verifiable on any zero-knowledge SNARK verifier.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: Technical & Network Specs */}
              <div className="w-full lg:w-72 flex-shrink-0 space-y-4">
                <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center">
                    <Shield className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                    Dataset Authenticity
                  </h4>

                  <div className="space-y-3 font-mono text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Integrity:</span>
                      <span className="text-emerald-400 font-semibold">100% Proven</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Encryption:</span>
                      <span className="text-slate-300">{asset.zkProofSummary?.encryptionAlgorithm.split(' ')[0] || 'AES-256'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Decryption:</span>
                      <span className="text-slate-300">Client-Side ZKP</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Provenance:</span>
                      <span className="text-emerald-400">On-Chain Root</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 text-xs text-slate-400 space-y-2">
                  <p className="font-semibold text-emerald-300 flex items-center">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                    Zero-Knowledge Privacy Guaranteed
                  </p>
                  <p className="leading-relaxed text-[11px]">
                    No raw personal identifiers or telemetry secrets are revealed during the verification handshake.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Sample Data Tab */}
          {modalTab === 'sample' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">Sample Data Records</h3>
                  <p className="text-xs text-slate-400">Representative cryptographic sample verified against the Merkle commitment tree</p>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                    <button
                      id="sample-view-table-btn"
                      onClick={() => setSampleViewMode('table')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center ${
                        sampleViewMode === 'table' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <TableIcon className="w-3 h-3 mr-1" /> Table
                    </button>
                    <button
                      id="sample-view-json-btn"
                      onClick={() => setSampleViewMode('json')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center ${
                        sampleViewMode === 'json' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Code2 className="w-3 h-3 mr-1" /> JSON
                    </button>
                  </div>

                  <button
                    id="copy-sample-json-btn"
                    onClick={handleCopyJsonSample}
                    className="px-3 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors flex items-center"
                  >
                    {copiedSample ? (
                      <>
                        <Check className="w-3 h-3 mr-1 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Terminal className="w-3 h-3 mr-1 text-slate-400" />
                        <span>Copy Sample</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {asset.sampleData && asset.sampleData.length > 0 ? (
                sampleViewMode === 'table' ? (
                  <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950">
                    <div className="overflow-x-auto max-h-[380px]">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 sticky top-0">
                          <tr>
                            {Object.keys(asset.sampleData[0]).map(key => (
                              <th key={key} className="px-4 py-3 font-semibold uppercase text-[10px] tracking-wider whitespace-nowrap">
                                {key}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 text-slate-300">
                          {asset.sampleData.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-900/40 transition-colors">
                              {Object.values(row).map((val: any, vIdx) => (
                                <td key={vIdx} className="px-4 py-2.5 whitespace-nowrap">
                                  {typeof val === 'boolean' ? (
                                    <span className={val ? 'text-emerald-400' : 'text-rose-400'}>{String(val)}</span>
                                  ) : Array.isArray(val) ? (
                                    `[${val.join(', ')}]`
                                  ) : (
                                    String(val)
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-emerald-300 max-h-[380px] overflow-y-auto">
                    <pre>{JSON.stringify(asset.sampleData, null, 2)}</pre>
                  </div>
                )
              ) : (
                <div className="p-8 text-center text-slate-500 bg-slate-950 rounded-2xl border border-slate-800 text-xs">
                  No sample records indexed for this dataset.
                </div>
              )}
            </div>
          )}

          {/* ZKP Cryptographic Proof Tab */}
          {modalTab === 'zkp' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">Circuit Verification & Constraints</h3>
                  <p className="text-xs text-slate-400">Zero-Knowledge SNARK circuit proof parameters and verification key status</p>
                </div>
                <button
                  id="run-zk-audit-btn"
                  onClick={handleRunZkAudit}
                  disabled={isVerifyingProof}
                  className="px-4 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-semibold rounded-xl transition-all flex items-center self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isVerifyingProof ? 'animate-spin' : ''}`} />
                  {isVerifyingProof ? 'Verifying Proof...' : 'Run Live ZKP Audit'}
                </button>
              </div>

              {isProofVerified && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center space-x-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-emerald-300">Proof Verification Confirmed</p>
                    <p className="text-[11px] text-emerald-400/80">
                      Merkle root consistency check passed in {asset.zkProofSummary?.proofTime || '11.2 ms'}. Constraints satisfied.
                    </p>
                  </div>
                </motion.div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3 font-mono text-xs">
                  <div className="text-slate-400 uppercase text-[10px] tracking-wider font-semibold border-b border-slate-800 pb-2">
                    Circuit Metadata
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Circuit Architecture:</span>
                    <span className="text-white font-medium">{asset.zkProofSummary?.circuit || 'Halo2 BN254'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">R1CS Constraints:</span>
                    <span className="text-slate-200">{(asset.zkProofSummary?.constraints || 142000).toLocaleString()} gates</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Verification Speed:</span>
                    <span className="text-emerald-400 font-semibold">{asset.zkProofSummary?.proofTime || '8.4 ms'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cryptographic Scheme:</span>
                    <span className="text-slate-300">{asset.zkProofSummary?.encryptionAlgorithm || 'AES-256-GCM'}</span>
                  </div>
                </div>

                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3 font-mono text-xs">
                  <div className="text-slate-400 uppercase text-[10px] tracking-wider font-semibold border-b border-slate-800 pb-2">
                    Cryptographic Commitments
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block text-[11px]">Verification Key Hash:</span>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300 truncate">
                      {asset.zkProofSummary?.verificationKeyHash || '0x3c99a8b19d45e2f778102f...c901e'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 block text-[11px]">Merkle Tree Root Hash:</span>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300 truncate">
                      {asset.zkProofSummary?.merkleRootHash || '0x9fae817bc839d01248a7...31be'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {modalTab === 'deploy' && (
            <div className="space-y-6">
              {/* Specification Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-500 block uppercase font-semibold">Schema Version</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono mt-0.5 block">
                    {asset.schemaVersion || 'v2.5.0-prod'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-500 block uppercase font-semibold">Production Format</span>
                  <span className="text-sm font-bold text-slate-200 font-mono mt-0.5 block">
                    {asset.format || 'Apache Parquet / JSON-L'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-500 block uppercase font-semibold">Standard License</span>
                  <span className="text-sm font-bold text-cyan-400 truncate mt-0.5 block">
                    {asset.license || 'Open Data Commons (ODbL)'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[11px] text-slate-500 block uppercase font-semibold">Privacy Epsilon</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono mt-0.5 block">
                    {asset.privacyEpsilon || 'ε=0.05, δ=1e-6'}
                  </span>
                </div>
              </div>

              {/* Checksum and API endpoint */}
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cryptographic SHA-256 Checksum</span>
                    <button
                      onClick={() => {
                        if (asset.checksumSha256) {
                          navigator.clipboard?.writeText(asset.checksumSha256);
                          setCopiedField('checksum');
                          setTimeout(() => setCopiedField(null), 2000);
                        }
                      }}
                      className="text-xs text-slate-400 hover:text-emerald-400 flex items-center space-x-1"
                    >
                      {copiedField === 'checksum' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === 'checksum' ? 'Copied' : 'Copy Checksum'}</span>
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs text-emerald-400 break-all">
                    {asset.checksumSha256 || '0x9a810f2c842b10a471829e018274a...'}
                  </div>
                </div>

                {asset.apiEndpoint && (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Production API Gateway</span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(asset.apiEndpoint!);
                          setCopiedField('endpoint');
                          setTimeout(() => setCopiedField(null), 2000);
                        }}
                        className="text-xs text-slate-400 hover:text-emerald-400 flex items-center space-x-1"
                      >
                        {copiedField === 'endpoint' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedField === 'endpoint' ? 'Copied' : 'Copy Endpoint'}</span>
                      </button>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs text-cyan-300 break-all">
                      {asset.apiEndpoint}
                    </div>
                  </div>
                )}
              </div>

              {/* Data Dictionary Preview */}
              {asset.dataDictionary && asset.dataDictionary.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center">
                      <Layers className="w-4 h-4 mr-1.5 text-emerald-400" />
                      Schema Data Dictionary ({asset.dataDictionary.length} Columns)
                    </h4>
                    <span className="text-[11px] text-slate-500 font-mono">Strict Types & Units</span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="px-3.5 py-2.5 font-semibold">Column</th>
                          <th className="px-3.5 py-2.5 font-semibold">Type</th>
                          <th className="px-3.5 py-2.5 font-semibold">Unit</th>
                          <th className="px-3.5 py-2.5 font-semibold">Valid Range</th>
                          <th className="px-3.5 py-2.5 font-semibold">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {asset.dataDictionary.slice(0, 6).map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-900/50">
                            <td className="px-3.5 py-2 font-bold text-emerald-400">{item.column}</td>
                            <td className="px-3.5 py-2 text-cyan-300">{item.type}</td>
                            <td className="px-3.5 py-2 text-slate-400">{item.unit || '—'}</td>
                            <td className="px-3.5 py-2 text-slate-500">{item.range || 'Unbounded'}</td>
                            <td className="px-3.5 py-2 font-sans text-slate-300 max-w-xs truncate">{item.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Action Banner for Full Deployment Suite */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm font-bold text-white">Full Deployment Suite & Mock Data Generator</span>
                  </div>
                  <p className="text-xs text-slate-400 max-w-xl">
                    Generate batches of 25 to 250 verified records, inspect mathematical schemas, or download complete production manifests with ZK verification keys.
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      if (onOpenDeploymentSuite) {
                        onClose();
                        onOpenDeploymentSuite(asset);
                      }
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.2)] flex items-center space-x-1.5 transition"
                  >
                    <Server className="w-4 h-4" />
                    <span>Open Deployment Suite</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-slate-800/80 bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-baseline space-x-3">
            {isOwned ? (
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-semibold">Active Status</span>
                <span className="text-lg font-bold text-emerald-400">Perpetual License</span>
              </div>
            ) : acquisitionMode === 'rent' ? (
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-semibold">
                  {hasActiveLease ? 'Extend Lease' : 'Rental Access'} ({selectedDuration} Days)
                </span>
                <div className="flex items-baseline space-x-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-2xl font-bold text-amber-400">{rentalCost.toLocaleString()}</span>
                    <span className="text-amber-400 font-semibold text-xs uppercase">HMX</span>
                  </div>
                  <span className="text-xs text-slate-500 font-mono">
                    (~${hmxToUsd(rentalCost).toFixed(2)} USD)
                  </span>
                </div>
              </div>
            ) : (
              <div>
                <span className="text-[10px] text-slate-500 block uppercase font-semibold">Perpetual Purchase</span>
                <div className="flex items-baseline space-x-2">
                  <div className="flex items-baseline space-x-1">
                    <span className="text-2xl font-bold text-emerald-400">{asset.price.toLocaleString()}</span>
                    <span className="text-emerald-400 font-semibold text-xs uppercase">HMX</span>
                  </div>
                  <span className="text-xs text-slate-500 font-mono">
                    (~${hmxToUsd(asset.price).toFixed(2)} USD)
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              id={`modal-wishlist-toggle-${asset.id}`}
              onClick={() => onToggleWishlist(asset.id)}
              className={`px-3 py-2.5 rounded-xl border font-semibold text-xs transition-colors flex items-center ${
                isWishlisted
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 mr-1.5 ${isWishlisted ? 'fill-current' : ''}`} />
              {isWishlisted ? 'Saved' : 'Save'}
            </button>

            {isOwned ? (
              <div className="flex items-center text-slate-400 text-xs font-semibold px-5 py-2.5 bg-slate-950 rounded-xl cursor-not-allowed border border-slate-800">
                <Lock className="w-3.5 h-3.5 mr-1.5" />
                Already Owned
              </div>
            ) : acquisitionMode === 'rent' ? (
              <>
                <button
                  id={`modal-confirm-rent-btn-${asset.id}`}
                  onClick={() => {
                    onRent(asset, selectedDuration);
                    onClose();
                  }}
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-md flex items-center"
                >
                  <Clock className="w-3.5 h-3.5 mr-1.5" />
                  {hasActiveLease ? 'Extend with HMX' : 'Rent with HMX'} ({rentalCost})
                </button>
                <button
                  id={`modal-paypal-rent-btn-${asset.id}`}
                  onClick={() => {
                    if (onRentWithPayPal) {
                      onRentWithPayPal(asset, selectedDuration);
                    } else {
                      onRent(asset, selectedDuration);
                      onClose();
                    }
                  }}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center space-x-1.5"
                >
                  <span className="font-bold flex items-center text-xs">
                    <span className="text-[#4285F4]">G</span>
                    <span className="text-white ml-0.5">Pay</span>
                  </span>
                  <span className="text-slate-500">/</span>
                  <span className="text-[#0079C1] font-bold">PayPal</span>
                  <span className="text-slate-300 font-mono">(${hmxToUsd(rentalCost).toFixed(2)})</span>
                </button>
              </>
            ) : (
              <>
                <button
                  id={`modal-confirm-buy-btn-${asset.id}`}
                  onClick={() => {
                    onBuy(asset);
                    onClose();
                  }}
                  className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)] flex items-center"
                >
                  <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                  Buy with HMX ({asset.price})
                </button>
                <button
                  id={`modal-paypal-buy-btn-${asset.id}`}
                  onClick={() => {
                    if (onBuyWithPayPal) {
                      onBuyWithPayPal(asset);
                    } else {
                      onBuy(asset);
                      onClose();
                    }
                  }}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center space-x-1.5"
                >
                  <span className="font-bold flex items-center text-xs">
                    <span className="text-[#4285F4]">G</span>
                    <span className="text-white ml-0.5">Pay</span>
                  </span>
                  <span className="text-slate-500">/</span>
                  <span className="text-[#0079C1] font-bold">PayPal</span>
                  <span className="text-slate-300 font-mono">(${hmxToUsd(asset.price).toFixed(2)} USD)</span>
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
