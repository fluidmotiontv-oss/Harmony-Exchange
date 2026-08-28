import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { DataAsset, RentalRecord } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, Shield, Lock, Cpu, Cloud, Stethoscope, Microscope, 
  Search, Bookmark, Clock, X, ArrowUpDown, Filter, Sparkles, 
  Check, Copy, HardDrive, Zap, Tag, CheckCircle2, ChevronRight,
  Sprout, HeartPulse, Recycle, Leaf, Waves, Sun, Compass, Server
} from 'lucide-react';
import AssetModal from './AssetModal';
import { formatTimeRemaining } from '../utils';

const iconMap: Record<string, React.ReactNode> = {
  'Regenerative Agriculture': <Sprout className="w-3.5 h-3.5 text-emerald-400" />,
  'Clean Energy': <Zap className="w-3.5 h-3.5 text-amber-400" />,
  'Preventive Health': <HeartPulse className="w-3.5 h-3.5 text-rose-400" />,
  'Productive Futures': <Sparkles className="w-3.5 h-3.5 text-indigo-400" />,
  'Circular Materials': <Recycle className="w-3.5 h-3.5 text-teal-400" />,
  'Sustainable Living': <Leaf className="w-3.5 h-3.5 text-lime-400" />,
  'Marine Ecology': <Waves className="w-3.5 h-3.5 text-cyan-400" />,
  'Climate': <Cloud className="w-3.5 h-3.5 text-sky-400" />,
  'Machine Learning': <Cpu className="w-3.5 h-3.5 text-blue-400" />,
  'Healthcare': <Stethoscope className="w-3.5 h-3.5 text-red-400" />,
  'Finance': <Database className="w-3.5 h-3.5 text-slate-400" />,
  'Research': <Microscope className="w-3.5 h-3.5 text-purple-400" />
};

const THEME_PRESETS = [
  { id: 'all', label: 'All Catalog', categories: [] },
  { id: 'organic', label: '🌱 Organic & Soil Dynamics', categories: ['Regenerative Agriculture'] },
  { id: 'clean-energy', label: '⚡ Clean Energy & Climate', categories: ['Clean Energy', 'Climate'] },
  { id: 'preventive-health', label: '❤️ Preventive Health & Microbiome', categories: ['Preventive Health', 'Healthcare'] },
  { id: 'productive-futures', label: '🚀 Productive & Circular Futures', categories: ['Productive Futures', 'Circular Materials'] },
  { id: 'marine-living', label: '🌊 Marine & Sustainable Living', categories: ['Marine Ecology', 'Sustainable Living'] }
];

export default function Marketplace({
  assets,
  ownedAssets,
  rentedAssets,
  wishlistedAssets,
  onBuy,
  onRent,
  onBuyWithPayPal,
  onRentWithPayPal,
  onToggleWishlist,
  onOpenDeploymentSuite
}: {
  assets: DataAsset[];
  ownedAssets: string[];
  rentedAssets: RentalRecord[];
  wishlistedAssets: string[];
  onBuy: (asset: DataAsset) => void;
  onRent: (asset: DataAsset, durationDays: number) => void;
  onBuyWithPayPal?: (asset: DataAsset) => void;
  onRentWithPayPal?: (asset: DataAsset, durationDays: number) => void;
  onToggleWishlist: (assetId: string) => void;
  onOpenDeploymentSuite?: (asset: DataAsset) => void;
}) {
  const [view, setView] = useState<'listings' | 'wishlist' | 'analytics'>('listings');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'size'>('featured');
  const [selectedAsset, setSelectedAsset] = useState<DataAsset | null>(null);
  const [copiedProvider, setCopiedProvider] = useState<string | null>(null);

  // Extract unique categories
  const categories = useMemo(() => {
    const cats = Array.from(new Set(assets.map(a => a.category)));
    return ['All', ...cats];
  }, [assets]);

  // Filter and sort assets
  const filteredAssets = useMemo(() => {
    return assets.filter(asset => {
      // Theme preset filter
      if (selectedTheme !== 'all') {
        const theme = THEME_PRESETS.find(t => t.id === selectedTheme);
        if (theme && theme.categories.length > 0) {
          if (!theme.categories.includes(asset.category)) {
            return false;
          }
        }
      }

      // Category filter
      if (selectedCategory !== 'All' && asset.category !== selectedCategory) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = asset.title.toLowerCase().includes(query);
        const matchesDesc = asset.description.toLowerCase().includes(query);
        const matchesCategory = asset.category.toLowerCase().includes(query);
        const matchesTags = asset.tags.some(t => t.toLowerCase().includes(query));
        const matchesProvider = asset.provider.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesCategory && !matchesTags && !matchesProvider) {
          return false;
        }
      }

      // Wishlist view
      if (view === 'wishlist' && !wishlistedAssets.includes(asset.id)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'size') {
        // Simple numeric size comparator
        const numA = parseFloat(a.size) * (a.size.includes('TB') ? 1000 : a.size.includes('GB') ? 1 : 0.001);
        const numB = parseFloat(b.size) * (b.size.includes('TB') ? 1000 : b.size.includes('GB') ? 1 : 0.001);
        return numB - numA;
      }
      return 0; // 'featured' keeps curated order
    });
  }, [assets, selectedTheme, selectedCategory, searchQuery, view, wishlistedAssets, sortBy]);

  // Dynamic Total Volume
  const totalVolumeTB = useMemo(() => {
    let tbSum = 0;
    for (const a of assets) {
      const val = parseFloat(a.size);
      if (a.size.includes('TB')) tbSum += val;
      else if (a.size.includes('GB')) tbSum += val / 1000;
      else if (a.size.includes('MB')) tbSum += val / 1000000;
    }
    return tbSum.toFixed(1);
  }, [assets]);

  // Dynamic constraints
  const totalConstraints = useMemo(() => {
    const sum = assets.reduce((acc, a) => acc + (a.zkProofSummary?.constraints || 0), 0);
    return (sum / 1000000).toFixed(2) + 'M+';
  }, [assets]);

  // Analytics Category Data
  const categoryData = useMemo(() => {
    const counts = assets.reduce((acc, asset) => {
      acc[asset.category] = (acc[asset.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [assets]);

  const COLORS = [
    '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', 
    '#ec4899', '#f59e0b', '#84cc16', '#14b8a6', 
    '#6366f1', '#f43f5e', '#eab308', '#a855f7'
  ];

  const copyProvider = (e: React.MouseEvent, provider: string) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(provider);
    setCopiedProvider(provider);
    setTimeout(() => setCopiedProvider(null), 2000);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedTheme('all');
    setSelectedCategory('All');
    setSortBy('featured');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Decentralized Data Market</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Live Network
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Zero-knowledge cryptographic datasets verified with zk-SNARK constraints. Rent ephemeral leases or purchase perpetual ownership.
          </p>
        </div>

        {/* View Switcher Controls */}
        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 p-1 rounded-xl self-start lg:self-auto">
          <button
            id="tab-view-listings"
            onClick={() => setView('listings')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              view === 'listings'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Listings ({assets.length})
          </button>
          <button
            id="tab-view-wishlist"
            onClick={() => setView('wishlist')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center ${
              view === 'wishlist'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 mr-1 text-amber-400" />
            Wishlist ({wishlistedAssets.length})
          </button>
          <button
            id="tab-view-analytics"
            onClick={() => setView('analytics')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              view === 'analytics'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Market Analytics
          </button>
        </div>
      </div>

      {/* Filter and Search Bar (Only shown for listings/wishlist) */}
      {view !== 'analytics' && (
        <div className="space-y-3.5">
          {/* Quick Theme Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold mr-1 flex items-center">
              <Compass className="w-3 h-3 mr-1" />
              Focus:
            </span>
            {THEME_PRESETS.map(preset => {
              const isSelected = selectedTheme === preset.id;
              return (
                <button
                  key={preset.id}
                  id={`theme-preset-${preset.id}`}
                  onClick={() => {
                    setSelectedTheme(preset.id);
                    setSelectedCategory('All'); // Reset category when switching overarching theme
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Search Input & Sort Selector */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="marketplace-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search datasets by title, keywords, category, or provider (e.g. soil, solar, microbiome, clean air)..."
                className="w-full bg-slate-900/90 border border-slate-800/90 rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-all shadow-inner"
              />
              {searchQuery && (
                <button
                  id="clear-search-btn"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sort Selector & Deployment Suite */}
            <div className="flex items-center space-x-2">
              {onOpenDeploymentSuite && (
                <button
                  id="marketplace-open-deployment-suite-btn"
                  onClick={() => onOpenDeploymentSuite(filteredAssets[0] || assets[0])}
                  className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition shadow-sm whitespace-nowrap"
                  title="Open interactive Deployment Suite and Data Generator"
                >
                  <Server className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Deployment Suite</span>
                  <span className="sm:hidden">Deploy</span>
                </button>
              )}

              <div className="relative">
                <select
                  id="marketplace-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  aria-label="Sort datasets by"
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500 appearance-none pr-8 cursor-pointer font-medium"
                >
                  <option value="featured">Sort: Curated Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="size">Size: Largest First</option>
                </select>
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold mr-1 flex items-center">
              <Filter className="w-3 h-3 mr-1" />
              Vertical:
            </span>
            {categories.map(cat => {
              const isSelected = selectedCategory === cat;
              const count = cat === 'All' ? assets.length : assets.filter(a => a.category === cat).length;
              return (
                <button
                  key={cat}
                  id={`cat-filter-${cat.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => {
                    setSelectedCategory(cat);
                    if (cat !== 'All') setSelectedTheme('all');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap flex items-center space-x-1.5 ${
                    isSelected
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-sm'
                      : 'bg-slate-900/80 text-slate-400 border border-slate-800/80 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {cat !== 'All' && iconMap[cat] && <span className="opacity-80">{iconMap[cat]}</span>}
                  <span>{cat}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-emerald-500/30 text-emerald-200' : 'bg-slate-800 text-slate-500'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid or Empty State or Analytics */}
      {view === 'analytics' ? (
        <div className="space-y-6">
          {/* Top Key Metrics Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
              <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">Total Indexed Volume</div>
              <div className="text-3xl font-bold text-white mt-1.5">{totalVolumeTB} TB</div>
              <div className="text-xs text-emerald-400 flex items-center mt-2">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> 100% ZK-SNARK proven
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
              <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">Active Catalog Assets</div>
              <div className="text-3xl font-bold text-white mt-1.5">{assets.length} Datasets</div>
              <div className="text-xs text-slate-400 flex items-center mt-2">
                Across {categories.filter(c => c !== 'All').length} impact & scientific domains
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
              <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">Avg Perpetual Price</div>
              <div className="text-3xl font-bold text-emerald-400 mt-1.5">
                {Math.round(assets.reduce((sum, a) => sum + a.price, 0) / assets.length)} HMX
              </div>
              <div className="text-xs text-slate-400 flex items-center mt-2">
                Avg lease: ~{Math.round(assets.reduce((sum, a) => sum + (a.rentPrice || a.price * 0.35), 0) / assets.length)} HMX/mo
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
              <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">Circuit Constraints</div>
              <div className="text-3xl font-bold text-purple-400 mt-1.5">{totalConstraints}</div>
              <div className="text-xs text-purple-300/80 flex items-center mt-2">
                Zero plaintext data leakage
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6"
            >
              <h3 className="text-base font-semibold text-white mb-2">Category Distribution</h3>
              <p className="text-xs text-slate-400 mb-4">Proportion of zero-knowledge datasets indexed across verticals</p>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={75}
                      outerRadius={115}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '0.75rem', color: '#f8fafc', fontSize: '12px' }}
                      itemStyle={{ color: '#e2e8f0', borderWidth: 0 }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '16px', fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Domain Verification Matrix */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <h3 className="text-base font-semibold text-white mb-2">Cryptographic Verification Architecture</h3>
                <p className="text-xs text-slate-400 mb-4">State-of-the-art proving circuits securing each dataset vertical</p>
                <div className="space-y-2.5 max-h-[330px] overflow-y-auto pr-1">
                  {[
                    { domain: 'Regenerative Agriculture', circuit: 'Plonk SoilCarbonSequestrationProver', time: '9.1 ms', scheme: 'ChaCha20-Poly1305' },
                    { domain: 'Clean Energy & Microgrids', circuit: 'Groth16 CleanEnergyProvenance_BN254', time: '6.8 ms', scheme: 'AES-256-GCM' },
                    { domain: 'Preventive Health & Microbiome', circuit: 'Groth16 DifferentialMicrobiome_BN254', time: '13.4 ms', scheme: 'ChaCha20-Poly1305 (DP)' },
                    { domain: 'Productive Vertical Aeroponics', circuit: 'STARK ClosedLoopYieldAuditor', time: '10.2 ms', scheme: 'AES-256-CTR Yield Oracle' },
                    { domain: 'Circular Bio-Composites', circuit: 'Plonky2 BioMaterialIntegrity', time: '5.4 ms', scheme: 'XChaCha20-Poly1305' },
                    { domain: 'Biophilic Urban Air & Canopy', circuit: 'Halo2 CanopyAirPurityAggregator', time: '7.8 ms', scheme: 'ChaCha20-Poly1305' },
                    { domain: 'Marine Ecology & Blue Carbon', circuit: 'Groth16 BlueCarbonSinkValidator', time: '11.8 ms', scheme: 'AES-256-GCM Mesh' },
                    { domain: 'Atmospheric Climate Telemetry', circuit: 'Halo2 ClimateSensorAggregator_v3', time: '8.4 ms', scheme: 'ChaCha20-Poly1305' },
                    { domain: 'Deep Aquifer Hydrogeology', circuit: 'Plonk HydrogeologicalIntegrityOracle', time: '7.3 ms', scheme: 'ChaCha20-Poly1305' }
                  ].map((row, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs">
                      <div>
                        <span className="font-semibold text-white block">{row.domain}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{row.circuit}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-emerald-400 font-mono font-medium block">{row.time}</span>
                        <span className="text-[10px] text-slate-500">{row.scheme}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Consensus: Multi-Validator Proof Quorum</span>
                <span className="text-emerald-400 font-semibold">100% Cryptographically Audited</span>
              </div>
            </motion.div>
          </div>
        </div>
      ) : filteredAssets.length === 0 ? (
        /* Empty State */
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-slate-900 border border-slate-800 border-dashed rounded-3xl p-12 text-center max-w-xl mx-auto my-8"
        >
          <div className="w-16 h-16 bg-slate-950 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-800 shadow-inner">
            <Search className="w-8 h-8 text-slate-600" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">
            {view === 'wishlist' ? 'Your Wishlist is Empty' : 'No Datasets Match Your Criteria'}
          </h3>
          <p className="text-slate-400 text-xs leading-relaxed max-w-sm mx-auto mb-6">
            {view === 'wishlist'
              ? 'Click the bookmark icon on any dataset card in the marketplace to save it here for later review.'
              : `We couldn't find any dataset matching "${searchQuery || selectedCategory}". Try searching for terms like "soil", "solar", "microbiome", "aeroponics", or reset your filters.`}
          </p>
          {view === 'wishlist' ? (
            <button
              id="empty-view-listings-btn"
              onClick={() => setView('listings')}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded-xl shadow-lg transition-all"
            >
              Browse All Datasets
            </button>
          ) : (
            <button
              id="empty-clear-filters-btn"
              onClick={clearAllFilters}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl border border-slate-700 transition-all"
            >
              Reset All Filters
            </button>
          )}
        </motion.div>
      ) : (
        /* Dataset Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredAssets.map((asset, i) => {
            const isOwned = ownedAssets.includes(asset.id);
            const rentalRecord = rentedAssets.find(r => r.assetId === asset.id);
            const isRented = rentalRecord && rentalRecord.expiresAt > Date.now();
            const remainingInfo = rentalRecord ? formatTimeRemaining(rentalRecord.expiresAt) : null;
            const isWishlisted = wishlistedAssets.includes(asset.id);
            const baseRent = asset.rentPrice || Math.round(asset.price * 0.35);

            return (
              <motion.div
                id={`asset-card-${asset.id}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                key={asset.id}
                onClick={() => setSelectedAsset(asset)}
                className={`bg-slate-900/95 border rounded-2xl p-5 flex flex-col justify-between cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-xl ${
                  isOwned
                    ? 'border-emerald-500/30 hover:border-emerald-500/50'
                    : isRented
                    ? 'border-amber-500/30 hover:border-amber-500/50'
                    : 'border-slate-800/90 hover:border-slate-700'
                }`}
              >
                <div>
                  {/* Card Header: Category & Wishlist */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="flex items-center space-x-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-950 text-slate-300 border border-slate-800">
                        {iconMap[asset.category] || <Database className="w-3.5 h-3.5" />}
                        <span>{asset.category}</span>
                      </span>
                      {asset.updateFrequency && (
                        <span className="text-[10px] font-mono text-slate-500 hidden sm:inline-block">
                          {asset.updateFrequency}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-1.5">
                      {onOpenDeploymentSuite && (
                        <button
                          id={`card-deploy-btn-${asset.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenDeploymentSuite(asset);
                          }}
                          className="p-1.5 rounded-lg border border-slate-800 bg-slate-950 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40 transition-colors"
                          title="Open Deployment Suite & Schema"
                          aria-label="Open Deployment Suite"
                        >
                          <Server className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        id={`wishlist-btn-${asset.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(asset.id);
                        }}
                        aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          isWishlisted
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors line-clamp-1">
                    {asset.title}
                  </h3>
                  <p className="text-slate-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                    {asset.description}
                  </p>

                  {/* Metadata Chips: Size, Records, Provider */}
                  <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px] text-slate-400">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-950 border border-slate-800/80 font-mono">
                      <HardDrive className="w-3 h-3 mr-1 text-slate-500" />
                      {asset.size}
                    </span>
                    {asset.recordCount && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-950 border border-slate-800/80 font-mono text-slate-300">
                        <Zap className="w-3 h-3 mr-1 text-emerald-400" />
                        {asset.recordCount}
                      </span>
                    )}
                    <button
                      onClick={(e) => copyProvider(e, asset.provider)}
                      className="inline-flex items-center px-2 py-0.5 rounded bg-slate-950 border border-slate-800/80 font-mono text-slate-400 hover:text-white transition-colors"
                      title="Click to copy provider hash"
                    >
                      {copiedProvider === asset.provider ? (
                        <>
                          <Check className="w-3 h-3 mr-1 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 mr-1 text-slate-500" />
                          <span>{asset.provider}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {asset.tags.slice(0, 3).map(tag => (
                      <span
                        key={tag}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSearchQuery(tag);
                        }}
                        className="text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded-md bg-slate-950/60 text-slate-400 border border-slate-800 hover:border-slate-700 hover:text-slate-200 transition-colors"
                      >
                        #{tag}
                      </span>
                    ))}
                    {asset.tags.length > 3 && (
                      <span className="text-[10px] text-slate-600 px-1 py-0.5">
                        +{asset.tags.length - 3}
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer: Pricing & Action */}
                <div className="flex items-center justify-between mt-5 pt-3.5 border-t border-slate-800/70">
                  <div className="flex flex-col">
                    <div className="flex items-baseline space-x-1">
                      <span className="text-lg font-bold text-white">{asset.price.toLocaleString()}</span>
                      <span className="text-emerald-400 font-semibold text-xs">HMX</span>
                      <span className="text-slate-500 text-[10px]">Buy</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      or Rent from <span className="text-amber-400 font-semibold">{baseRent} HMX</span>/mo
                    </div>
                  </div>

                  {isOwned ? (
                    <div className="flex items-center text-slate-300 text-xs font-semibold px-3 py-2 bg-slate-950 rounded-xl border border-emerald-500/30">
                      <Lock className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                      Perpetual
                    </div>
                  ) : isRented ? (
                    <button
                      id={`leased-action-btn-${asset.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAsset(asset);
                      }}
                      className="flex items-center text-amber-300 text-xs font-semibold px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 rounded-xl border border-amber-500/30 transition-colors"
                    >
                      <Clock className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                      Leased ({remainingInfo?.text})
                    </button>
                  ) : (
                    <button
                      id={`inspect-btn-${asset.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAsset(asset);
                      }}
                      className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(16,185,129,0.15)] hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center space-x-1"
                    >
                      <span>Rent / Buy</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Asset Inspection & Acquisition Modal */}
      <AnimatePresence>
        {selectedAsset && (
          <AssetModal
            asset={selectedAsset}
            isOwned={ownedAssets.includes(selectedAsset.id)}
            rentalRecord={rentedAssets.find(r => r.assetId === selectedAsset.id)}
            isWishlisted={wishlistedAssets.includes(selectedAsset.id)}
            onClose={() => setSelectedAsset(null)}
            onBuy={onBuy}
            onRent={onRent}
            onBuyWithPayPal={onBuyWithPayPal}
            onRentWithPayPal={onRentWithPayPal}
            onToggleWishlist={onToggleWishlist}
            onOpenDeploymentSuite={onOpenDeploymentSuite}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
