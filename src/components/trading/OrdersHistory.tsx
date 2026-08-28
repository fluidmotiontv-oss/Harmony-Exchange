import React, { useState } from 'react';
import { 
  X, CheckCircle, Clock, ArrowDownRight, ArrowUpRight, 
  Download, Filter, Search, Trash2, Wallet, RefreshCw 
} from 'lucide-react';
import { UserOrder, WalletBalances, OrderSide } from '../../types/trading';

interface OrdersHistoryProps {
  orders: UserOrder[];
  walletBalances: WalletBalances;
  onCancelOrder: (orderId: string) => void;
  onCancelAllOrders: () => void;
}

type TabType = 'open' | 'history' | 'trades' | 'assets';

export default function OrdersHistory({
  orders,
  walletBalances,
  onCancelOrder,
  onCancelAllOrders
}: OrdersHistoryProps) {
  const [activeTab, setActiveTab] = useState<TabType>('open');
  const [sideFilter, setSideFilter] = useState<'all' | 'buy' | 'sell'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const openOrders = orders.filter(o => o.status === 'open');
  const orderHistory = orders.filter(o => o.status === 'filled' || o.status === 'cancelled');

  // Filtered orders
  const getFilteredList = (list: UserOrder[]) => {
    return list.filter(o => {
      const matchesSide = sideFilter === 'all' || o.side === sideFilter;
      const matchesSearch = o.pair.toLowerCase().includes(searchQuery.toLowerCase()) || o.id.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSide && matchesSearch;
    });
  };

  const displayedOpenOrders = getFilteredList(openOrders);
  const displayedHistory = getFilteredList(orderHistory);

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = ['Order ID', 'Date', 'Pair', 'Side', 'Type', 'Price', 'Amount', 'Executed', 'Fee', 'Total', 'Status'];
    const rows = orders.map(o => [
      o.id,
      new Date(o.timestamp).toISOString(),
      o.pair,
      o.side.toUpperCase(),
      o.type.toUpperCase(),
      o.price,
      o.amount,
      o.executedAmount,
      o.fee,
      o.total,
      o.status.toUpperCase()
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `harmony-orders-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-[#12161C] border border-[#1E2329] rounded-2xl flex flex-col overflow-hidden text-xs select-none">
      {/* Tabs and Controls Header */}
      <div className="p-3 border-b border-[#1E2329] bg-[#0B0E11] flex flex-wrap items-center justify-between gap-3">
        {/* Navigation Tabs */}
        <div className="flex items-center space-x-1 sm:space-x-2">
          <button
            id="tab-open-orders"
            type="button"
            onClick={() => setActiveTab('open')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center space-x-1.5 ${
              activeTab === 'open'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Open Orders</span>
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px]">
              {openOrders.length}
            </span>
          </button>

          <button
            id="tab-order-history"
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
              activeTab === 'history'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Order History
          </button>

          <button
            id="tab-trade-history"
            type="button"
            onClick={() => setActiveTab('trades')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
              activeTab === 'trades'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Trade History
          </button>

          <button
            id="tab-my-assets"
            type="button"
            onClick={() => setActiveTab('assets')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center space-x-1.5 ${
              activeTab === 'assets'
                ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Assets</span>
          </button>
        </div>

        {/* Right side: Search, Side Filter, Export, Cancel All */}
        <div className="flex items-center space-x-2">
          {/* Side filter pills */}
          {(activeTab === 'open' || activeTab === 'history' || activeTab === 'trades') && (
            <div className="flex items-center bg-[#181A20] rounded-lg p-0.5 border border-[#2B313A]/60">
              <button
                type="button"
                onClick={() => setSideFilter('all')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  sideFilter === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setSideFilter('buy')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  sideFilter === 'buy' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'
                }`}
              >
                Buy
              </button>
              <button
                type="button"
                onClick={() => setSideFilter('sell')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  sideFilter === 'sell' ? 'bg-red-500/20 text-red-400' : 'text-slate-400'
                }`}
              >
                Sell
              </button>
            </div>
          )}

          {/* Cancel All for Open Orders */}
          {activeTab === 'open' && openOrders.length > 0 && (
            <button
              id="cancel-all-orders-btn"
              type="button"
              onClick={onCancelAllOrders}
              className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-[11px] font-semibold flex items-center space-x-1 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              <span>Cancel All</span>
            </button>
          )}

          {/* Export CSV button */}
          <button
            type="button"
            onClick={handleExportCsv}
            title="Export History to CSV"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#181A20] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="overflow-x-auto min-h-[160px] max-h-[280px]">
        {/* TAB 1: OPEN ORDERS */}
        {activeTab === 'open' && (
          <table className="w-full text-left font-mono text-[11px]">
            <thead className="bg-[#0E1117] text-slate-500 text-[10px] uppercase font-semibold border-b border-[#1E2329]">
              <tr>
                <th className="px-4 py-2">Date / Time</th>
                <th className="px-4 py-2">Pair</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">Side</th>
                <th className="px-4 py-2 text-right">Price</th>
                <th className="px-4 py-2 text-right">Amount</th>
                <th className="px-4 py-2 text-right">Executed</th>
                <th className="px-4 py-2 text-right">Total</th>
                <th className="px-4 py-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2329]/40">
              {displayedOpenOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No active open orders found for current filter.
                  </td>
                </tr>
              ) : (
                displayedOpenOrders.map(order => (
                  <tr key={order.id} className="hover:bg-[#181A20]/50 transition-colors">
                    <td className="px-4 py-2.5 text-slate-400">{formatDate(order.timestamp)}</td>
                    <td className="px-4 py-2.5 font-bold text-white">{order.pair}</td>
                    <td className="px-4 py-2.5 uppercase text-slate-400">{order.type}</td>
                    <td className="px-4 py-2.5 font-bold">
                      <span className={`px-2 py-0.5 rounded text-[10px] ${
                        order.side === 'buy' ? 'bg-emerald-500/15 text-[#0ECB81]' : 'bg-red-500/15 text-[#F6465D]'
                      }`}>
                        {order.side.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-200">
                      ${order.price < 1 ? order.price.toFixed(5) : order.price.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-200">{order.amount.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right text-slate-400">
                      {((order.executedAmount / order.amount) * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-200">${order.total.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order.id)}
                        className="px-2.5 py-1 rounded bg-[#1E2329] hover:bg-red-500/20 text-slate-400 hover:text-red-400 text-[10px] font-semibold transition-colors"
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {/* TAB 2: ORDER HISTORY */}
        {activeTab === 'history' && (
          <table className="w-full text-left font-mono text-[11px]">
            <thead className="bg-[#0E1117] text-slate-500 text-[10px] uppercase font-semibold border-b border-[#1E2329]">
              <tr>
                <th className="px-4 py-2">Order ID</th>
                <th className="px-4 py-2">Date / Time</th>
                <th className="px-4 py-2">Pair</th>
                <th className="px-4 py-2">Side</th>
                <th className="px-4 py-2 text-right">Avg Price</th>
                <th className="px-4 py-2 text-right">Executed</th>
                <th className="px-4 py-2 text-right">Trading Fee</th>
                <th className="px-4 py-2 text-right">Total Value</th>
                <th className="px-4 py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2329]/40">
              {displayedHistory.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No order history recorded yet.
                  </td>
                </tr>
              ) : (
                displayedHistory.map(order => (
                  <tr key={order.id} className="hover:bg-[#181A20]/50 transition-colors">
                    <td className="px-4 py-2.5 text-slate-500 font-mono text-[10px]">{order.id}</td>
                    <td className="px-4 py-2.5 text-slate-400">{formatDate(order.timestamp)}</td>
                    <td className="px-4 py-2.5 font-bold text-white">{order.pair}</td>
                    <td className="px-4 py-2.5 font-bold">
                      <span className={`px-2 py-0.5 rounded text-[10px] ${
                        order.side === 'buy' ? 'bg-emerald-500/15 text-[#0ECB81]' : 'bg-red-500/15 text-[#F6465D]'
                      }`}>
                        {order.side.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-200">
                      ${order.price < 1 ? order.price.toFixed(5) : order.price.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-200">{order.executedAmount.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right text-slate-400">${order.fee.toFixed(3)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-200">${order.total.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        order.status === 'filled'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-slate-700/50 text-slate-400'
                      }`}>
                        {order.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {/* TAB 3: TRADE HISTORY */}
        {activeTab === 'trades' && (
          <table className="w-full text-left font-mono text-[11px]">
            <thead className="bg-[#0E1117] text-slate-500 text-[10px] uppercase font-semibold border-b border-[#1E2329]">
              <tr>
                <th className="px-4 py-2">Execution Time</th>
                <th className="px-4 py-2">Market Pair</th>
                <th className="px-4 py-2">Side</th>
                <th className="px-4 py-2 text-right">Fill Price</th>
                <th className="px-4 py-2 text-right">Filled Amount</th>
                <th className="px-4 py-2 text-right">Realized Fee</th>
                <th className="px-4 py-2 text-right">Settled Total</th>
                <th className="px-4 py-2 text-center">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2329]/40">
              {orderHistory.filter(o => o.status === 'filled').map(trade => (
                <tr key={`th-${trade.id}`} className="hover:bg-[#181A20]/50 transition-colors">
                  <td className="px-4 py-2.5 text-slate-400">{formatDate(trade.timestamp)}</td>
                  <td className="px-4 py-2.5 font-bold text-white">{trade.pair}</td>
                  <td className={`px-4 py-2.5 font-bold ${trade.side === 'buy' ? 'text-[#0ECB81]' : 'text-[#F6465D]'}`}>
                    {trade.side.toUpperCase()}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-200">
                    ${trade.price < 1 ? trade.price.toFixed(5) : trade.price.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-200">{trade.executedAmount.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right text-slate-400">${trade.fee.toFixed(3)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-200">${trade.total.toFixed(2)}</td>
                  <td className="px-4 py-2.5 text-center text-slate-400 text-[10px]">
                    {trade.type === 'limit' ? 'MAKER' : 'TAKER'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* TAB 4: ASSETS & BALANCES */}
        {activeTab === 'assets' && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {Object.values(walletBalances).map(asset => {
              const totalAmount = asset.available + asset.locked;
              const totalValUsd = totalAmount * asset.priceUsd;
              return (
                <div
                  key={asset.symbol}
                  className="p-3.5 rounded-xl bg-[#181A20] border border-[#2B313A] flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-sm text-white">{asset.symbol}</span>
                      <span className="text-[10px] text-slate-400 font-sans">{asset.name}</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 mt-1">
                      Avail: <span className="font-semibold text-emerald-400">{asset.available.toLocaleString()}</span>
                    </div>
                    {asset.locked > 0 && (
                      <div className="text-[10px] font-mono text-amber-400">
                        In Orders: {asset.locked.toLocaleString()}
                      </div>
                    )}
                  </div>

                  <div className="text-right font-mono">
                    <div className="text-xs font-bold text-white">
                      ${totalValUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      @ ${asset.priceUsd < 1 ? asset.priceUsd.toFixed(4) : asset.priceUsd.toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
