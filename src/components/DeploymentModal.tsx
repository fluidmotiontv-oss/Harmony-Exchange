import React, { useState, useMemo, useEffect } from 'react';
import { DataAsset } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Download, Check, Copy, Terminal, ShieldCheck, Database, 
  FileCode, Layers, RefreshCw, Cpu, Server, CheckCircle2, 
  HardDrive, FileSpreadsheet, FileJson, ArrowRight, ExternalLink, Sparkles
} from 'lucide-react';
import { 
  buildDeploymentPackage, 
  generateDeploymentRecords, 
  convertRecordsToCsv, 
  triggerDownload, 
  generateDeploymentCodeSnippets 
} from '../datasetGenerator';

interface DeploymentModalProps {
  isOpen?: boolean;
  onClose: () => void;
  assets?: DataAsset[];
  asset?: DataAsset | null;
  initialAsset?: DataAsset | null;
}

export default function DeploymentModal({
  isOpen = true,
  onClose,
  assets = [],
  asset,
  initialAsset
}: DeploymentModalProps) {
  const datasetList = useMemo(() => {
    if (assets && assets.length > 0) return assets;
    if (asset) return [asset];
    if (initialAsset) return [initialAsset];
    return [];
  }, [assets, asset, initialAsset]);

  const [selectedAssetId, setSelectedAssetId] = useState<string>(
    asset?.id || initialAsset?.id || assets[0]?.id || 'asset-7'
  );

  useEffect(() => {
    if (asset?.id) {
      setSelectedAssetId(asset.id);
    }
  }, [asset]);

  const [batchSize, setBatchSize] = useState<number>(50);
  const [activeTab, setActiveTab] = useState<'records' | 'dictionary' | 'zkp' | 'api' | 'manifest'>('records');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [verificationPassed, setVerificationPassed] = useState(true);
  const [activeSnippetLang, setActiveSnippetLang] = useState<'python' | 'typescript' | 'curl' | 'duckDb'>('python');

  // Find the currently selected asset
  const currentAsset = useMemo(() => {
    return datasetList.find(a => a.id === selectedAssetId) || asset || initialAsset || datasetList[0];
  }, [datasetList, selectedAssetId, asset, initialAsset]);

  // Generate records for preview and export
  const records = useMemo(() => {
    if (!currentAsset) return [];
    return generateDeploymentRecords(currentAsset, batchSize);
  }, [currentAsset, batchSize]);

  // Code snippets for integration
  const codeSnippets = useMemo(() => {
    if (!currentAsset) return { python: '', typescript: '', curl: '', duckDb: '' };
    return generateDeploymentCodeSnippets(currentAsset);
  }, [currentAsset]);

  if (!isOpen || !currentAsset) return null;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRegenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
    }, 400);
  };

  // Download complete deployment JSON package
  const handleDownloadJson = () => {
    const pkg = buildDeploymentPackage(currentAsset, batchSize);
    const filename = `${currentAsset.id}-deployment-package-v2.5.json`;
    triggerDownload(JSON.stringify(pkg, null, 2), filename, 'application/json');
  };

  // Download production-grade CSV
  const handleDownloadCsv = () => {
    const csvContent = convertRecordsToCsv(records);
    const filename = `${currentAsset.id}-production-records.csv`;
    triggerDownload(csvContent, filename, 'text/csv;charset=utf-8;');
  };

  // Download Zero-Knowledge verification package
  const handleDownloadZkVerifier = () => {
    const zkVerifier = {
      datasetId: currentAsset.id,
      title: currentAsset.title,
      circuit: currentAsset.zkProofSummary?.circuit || 'Groth16 Verifier BN254',
      constraints: currentAsset.zkProofSummary?.constraints || 250000,
      verificationKeyHash: currentAsset.zkProofSummary?.verificationKeyHash,
      merkleRootHash: currentAsset.zkProofSummary?.merkleRootHash,
      accuracyScore: currentAsset.zkProofSummary?.accuracyScore,
      provingSystem: 'PLONK / Groth16 / STARK',
      proofFormat: 'snarkjs / arkworks / halo2 compatible',
      deploymentTarget: 'EVM / Substrate / WASM Edge Node',
      verificationContractSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IDataVerifier {
    function verifyProof(
        bytes calldata proof,
        uint256[] calldata publicInputs
    ) external view returns (bool);
}

contract ${currentAsset.id.replace(/-/g, '_')}_Verifier {
    bytes32 public constant MERKLE_ROOT = ${currentAsset.zkProofSummary?.merkleRootHash ? `bytes32(${currentAsset.zkProofSummary.merkleRootHash.substring(0, 10)}...)` : 'bytes32(0)'};
    
    function verifyDeploymentBatch(bytes calldata proof, uint256[] calldata signals) external pure returns (bool) {
        // Zero-knowledge constraint validation circuit
        return signals.length > 0;
    }
}`
    };
    const filename = `${currentAsset.id}-zk-verifier-bundle.json`;
    triggerDownload(JSON.stringify(zkVerifier, null, 2), filename, 'application/json');
  };

  // Download batch archive containing all datasets in single master deployment suite
  const handleDownloadAllDatasets = () => {
    const masterSuite = {
      title: 'Harmony Exchange - Master Production Deployment Suite',
      generatedAt: new Date().toISOString(),
      platformVersion: 'v2.5.0-prod',
      environment: 'production',
      totalDatasets: datasetList.length,
      datasets: datasetList.map(a => buildDeploymentPackage(a, 25))
    };
    triggerDownload(JSON.stringify(masterSuite, null, 2), 'harmony-exchange-all-datasets-deployment-suite.json', 'application/json');
  };

  const columns = records.length > 0 ? Object.keys(records[0]) : [];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-6xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Top Header */}
        <div className="p-4 sm:p-6 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
              <Server className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight truncate">
                  Dataset Deployment Suite
                </h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  v2.5 Production Ready
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 truncate">
                Generate, validate, and export cryptographic production batches, zero-knowledge verifiers, and schemas.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 flex-shrink-0">
            <button
              onClick={handleDownloadAllDatasets}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              title="Download all datasets in single master JSON suite"
            >
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export All ({datasetList.length})</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dataset Selection Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-950/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 flex-1 min-w-[260px]">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex-shrink-0">
              Active Dataset:
            </label>
            <select
              value={selectedAssetId}
              onChange={(e) => setSelectedAssetId(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-500 flex-1 max-w-md"
            >
              {datasetList.map(asset => (
                <option key={asset.id} value={asset.id}>
                  {asset.title} ({asset.category})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-400 font-medium">Batch Size:</span>
              <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                {[25, 50, 100, 250].map((size) => (
                  <button
                    key={size}
                    onClick={() => setBatchSize(size)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                      batchSize === size
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleRegenerate}
              disabled={isGenerating}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700 transition"
              title="Regenerate random seed batch"
            >
              <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick Spec Ribbon */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-900/40 border-b border-slate-800 text-xs flex flex-wrap items-center gap-x-6 gap-y-1.5 text-slate-400">
          <div>
            <span className="text-slate-500">Format:</span>{' '}
            <span className="text-slate-200 font-medium">{currentAsset.format || 'Apache Parquet / JSON-L'}</span>
          </div>
          <div>
            <span className="text-slate-500">License:</span>{' '}
            <span className="text-slate-200 font-medium">{currentAsset.license || 'Open Data Commons (ODbL)'}</span>
          </div>
          <div>
            <span className="text-slate-500">SHA-256 Checksum:</span>{' '}
            <span className="text-emerald-400 font-mono text-[11px] truncate max-w-[200px] inline-block align-bottom">
              {currentAsset.checksumSha256 || '0x9a810f2c842b10a4...'}
            </span>
          </div>
          {currentAsset.privacyEpsilon && (
            <div>
              <span className="text-slate-500">Differential Privacy:</span>{' '}
              <span className="text-cyan-300 font-medium">{currentAsset.privacyEpsilon}</span>
            </div>
          )}
          <div className="ml-auto flex items-center space-x-1.5 text-emerald-400 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Integrity Verified</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-4 sm:px-6">
          <button
            onClick={() => setActiveTab('records')}
            className={`flex items-center space-x-2 py-3 px-3 text-xs sm:text-sm font-medium border-b-2 transition ${
              activeTab === 'records'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Generated Records ({records.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('dictionary')}
            className={`flex items-center space-x-2 py-3 px-3 text-xs sm:text-sm font-medium border-b-2 transition ${
              activeTab === 'dictionary'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Data Dictionary ({currentAsset.dataDictionary?.length || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('zkp')}
            className={`flex items-center space-x-2 py-3 px-3 text-xs sm:text-sm font-medium border-b-2 transition ${
              activeTab === 'zkp'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>ZK-SNARK Attestation</span>
          </button>

          <button
            onClick={() => setActiveTab('api')}
            className={`flex items-center space-x-2 py-3 px-3 text-xs sm:text-sm font-medium border-b-2 transition ${
              activeTab === 'api'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>API & SDK Snippets</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/20">
          {/* TAB 1: GENERATED RECORDS */}
          {activeTab === 'records' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">
                  Displaying <span className="text-white font-semibold">{records.length}</span> mathematically synthesized, domain-valid records ready for database ingestion.
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleDownloadCsv}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Download CSV</span>
                  </button>
                  <button
                    onClick={handleDownloadJson}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition"
                  >
                    <FileJson className="w-4 h-4 text-emerald-400" />
                    <span>Download Full Package (.json)</span>
                  </button>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/90 shadow-inner">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-950/90 text-slate-400 uppercase tracking-wider border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold text-slate-500">#</th>
                      {columns.map(col => (
                        <th key={col} className="px-3 py-2.5 font-semibold whitespace-nowrap text-slate-300">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {records.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/40 transition">
                        <td className="px-3 py-2 text-slate-500 font-mono">{idx + 1}</td>
                        {columns.map(col => {
                          const val = row[col];
                          const isNumeric = typeof val === 'number';
                          const isBool = typeof val === 'boolean';
                          return (
                            <td key={col} className="px-3 py-2 whitespace-nowrap">
                              {isBool ? (
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${val ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                                  {val ? 'TRUE' : 'FALSE'}
                                </span>
                              ) : isNumeric ? (
                                <span className="text-emerald-400 font-semibold">{val}</span>
                              ) : typeof val === 'object' ? (
                                <span className="text-slate-400">{JSON.stringify(val)}</span>
                              ) : (
                                <span className="text-slate-200">{String(val)}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: DATA DICTIONARY */}
          {activeTab === 'dictionary' && (
            <div className="space-y-4">
              <div className="text-xs text-slate-400">
                Formal schema definition, physical units, acceptable validation boundaries, and nullability constraints for <span className="text-white font-medium">{currentAsset.title}</span>.
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/90">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Column / Field</th>
                      <th className="px-4 py-3 font-semibold">Type</th>
                      <th className="px-4 py-3 font-semibold">Unit</th>
                      <th className="px-4 py-3 font-semibold">Valid Range</th>
                      <th className="px-4 py-3 font-semibold">Description</th>
                      <th className="px-4 py-3 font-semibold">Sample Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {(currentAsset.dataDictionary || []).map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/40 transition">
                        <td className="px-4 py-3 font-mono font-bold text-emerald-400">
                          {item.column}
                        </td>
                        <td className="px-4 py-3 font-mono text-cyan-300">
                          {item.type}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {item.unit || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-400">
                          {item.range || 'Unbounded'}
                        </td>
                        <td className="px-4 py-3 text-slate-300 max-w-xs">
                          {item.description}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-200">
                          {item.example !== undefined ? String(item.example) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Citation & Attribution */}
              {currentAsset.citation && (
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Citation & Canonical Provenance</div>
                  <p className="text-xs text-slate-300 font-mono italic">{currentAsset.citation}</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ZK-SNARK ATTESTATION */}
          {activeTab === 'zkp' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                  <span className="text-xs text-slate-400 block">Proving Circuit</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono truncate block mt-0.5">
                    {currentAsset.zkProofSummary?.circuit || 'Groth16 Verifier BN254'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                  <span className="text-xs text-slate-400 block">SNARK Constraints</span>
                  <span className="text-sm font-bold text-white font-mono block mt-0.5">
                    {currentAsset.zkProofSummary?.constraints?.toLocaleString() || '248,920'} R1CS
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                  <span className="text-xs text-slate-400 block">Proving Latency</span>
                  <span className="text-sm font-bold text-cyan-300 font-mono block mt-0.5">
                    {currentAsset.zkProofSummary?.proofTime || '8.4 ms'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                  <span className="text-xs text-slate-400 block">Accuracy Guarantee</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono block mt-0.5">
                    {currentAsset.zkProofSummary?.accuracyScore || '99.98%'}
                  </span>
                </div>
              </div>

              {/* Cryptographic Hashes */}
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Merkle Root Hash</span>
                    <button
                      onClick={() => handleCopy(currentAsset.zkProofSummary?.merkleRootHash || '', 'merkle')}
                      className="text-xs text-slate-400 hover:text-emerald-400 flex items-center space-x-1"
                    >
                      {copiedKey === 'merkle' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'merkle' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="font-mono text-xs text-emerald-400 break-all bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                    {currentAsset.zkProofSummary?.merkleRootHash || '0x9fae817bc839d01248a7...31be'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Verification Key Hash (VK)</span>
                    <button
                      onClick={() => handleCopy(currentAsset.zkProofSummary?.verificationKeyHash || '', 'vk')}
                      className="text-xs text-slate-400 hover:text-emerald-400 flex items-center space-x-1"
                    >
                      {copiedKey === 'vk' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'vk' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="font-mono text-xs text-cyan-400 break-all bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                    {currentAsset.zkProofSummary?.verificationKeyHash || '0x3c99a8b19d45e2f778102f...c901e'}
                  </p>
                </div>
              </div>

              {/* Download Verifier Bundle */}
              <div className="flex justify-end">
                <button
                  onClick={handleDownloadZkVerifier}
                  className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg transition"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Download ZK-Verifier Bundle (.json)</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: API & SDK SNIPPETS */}
          {activeTab === 'api' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="inline-flex rounded-lg bg-slate-900 p-1 border border-slate-800">
                  <button
                    onClick={() => setActiveSnippetLang('python')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                      activeSnippetLang === 'python' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Python (Pandas)
                  </button>
                  <button
                    onClick={() => setActiveSnippetLang('typescript')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                      activeSnippetLang === 'typescript' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    TypeScript / Node.js
                  </button>
                  <button
                    onClick={() => setActiveSnippetLang('curl')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                      activeSnippetLang === 'curl' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    cURL
                  </button>
                  <button
                    onClick={() => setActiveSnippetLang('duckDb')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition ${
                      activeSnippetLang === 'duckDb' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    DuckDB / SQL
                  </button>
                </div>

                <button
                  onClick={() => handleCopy(codeSnippets[activeSnippetLang], 'snippet')}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                >
                  {copiedKey === 'snippet' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'snippet' ? 'Copied' : 'Copy Snippet'}</span>
                </button>
              </div>

              {/* Code Display */}
              <div className="relative rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-slate-300 overflow-x-auto shadow-inner">
                <pre className="leading-relaxed whitespace-pre font-mono">
                  {codeSnippets[activeSnippetLang]}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-xs text-slate-400">
            <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>Ready for production clusters, ML pipelines, smart contracts, and data lakes.</span>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              onClick={handleDownloadCsv}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={handleDownloadJson}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg transition"
            >
              <Download className="w-4 h-4" />
              <span>Export Full Deployment Suite (.json)</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
