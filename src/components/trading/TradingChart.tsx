import React, { useState, useMemo } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, 
  BarChart, Bar, ComposedChart, Line, ReferenceLine 
} from 'recharts';
import { 
  BarChart2, TrendingUp, Maximize2, Minimize2, Activity, 
  Layers, Eye, RefreshCw, ZoomIn, ZoomOut 
} from 'lucide-react';
import { CandleData, TimeFrame, TradingPair, OrderBookState } from '../../types/trading';

interface TradingChartProps {
  currentPair: TradingPair;
  candleData: CandleData[];
  timeFrame: TimeFrame;
  onChangeTimeFrame: (tf: TimeFrame) => void;
  orderBook: OrderBookState;
}

type ChartType = 'candlestick' | 'line' | 'depth';

export default function TradingChart({
  currentPair,
  candleData,
  timeFrame,
  onChangeTimeFrame,
  orderBook
}: TradingChartProps) {
  const [chartType, setChartType] = useState<ChartType>('candlestick');
  const [showMA, setShowMA] = useState(true);
  const [showVolume, setShowVolume] = useState(true);
  const [hoveredCandle, setHoveredCandle] = useState<CandleData | null>(null);

  const timeFrames: TimeFrame[] = ['1M', '5M', '15M', '1H', '4H', '1D'];

  // Latest candle info for top bar status
  const latestCandle = candleData[candleData.length - 1] || {
    open: currentPair.lastPrice,
    high: currentPair.lastPrice,
    low: currentPair.lastPrice,
    close: currentPair.lastPrice,
    volume: 0,
    time: ''
  };

  const activeCandle = hoveredCandle || latestCandle;
  const isBullish = activeCandle.close >= activeCandle.open;
  const candleChange = activeCandle.close - activeCandle.open;
  const candleChangePct = activeCandle.open > 0 ? (candleChange / activeCandle.open) * 100 : 0;

  // Min & Max calculations for auto-scaling Y-Axis
  const { minPrice, maxPrice } = useMemo(() => {
    if (!candleData.length) return { minPrice: 0, maxPrice: 100 };
    let min = Infinity;
    let max = -Infinity;
    candleData.forEach(c => {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
    });
    const padding = (max - min) * 0.1 || min * 0.02;
    return {
      minPrice: Math.max(0, min - padding),
      maxPrice: max + padding
    };
  }, [candleData]);

  // Depth chart data preparation
  const depthData = useMemo(() => {
    if (chartType !== 'depth') return [];
    
    // Sort bids ascending for depth chart
    const bidsCopy = [...orderBook.bids].reverse();
    const asksCopy = [...orderBook.asks];

    const points: Array<{ price: number; bidVolume?: number; askVolume?: number }> = [];

    bidsCopy.forEach(b => {
      points.push({ price: b.price, bidVolume: b.total });
    });

    asksCopy.forEach(a => {
      points.push({ price: a.price, askVolume: a.total });
    });

    return points;
  }, [orderBook, chartType]);

  // Formatter for price labels
  const formatPrice = (val: number) => {
    if (val === undefined || isNaN(val)) return '';
    if (val < 1) return val.toFixed(currentPair.priceDecimals);
    return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: currentPair.priceDecimals });
  };

  // Custom Candlestick SVG Bar component for Recharts ComposedChart
  const CustomCandleBar = (props: any) => {
    const { x, y, width, height, payload } = props;
    if (!payload || !props.yAxis) return null;

    const yAxis = props.yAxis;
    const openY = yAxis.scale(payload.open);
    const closeY = yAxis.scale(payload.close);
    const highY = yAxis.scale(payload.high);
    const lowY = yAxis.scale(payload.low);

    const isUp = payload.close >= payload.open;
    const color = isUp ? '#0ECB81' : '#F6465D';

    const candleWidth = Math.max(width * 0.7, 3);
    const candleX = x + (width - candleWidth) / 2;
    const bodyY = Math.min(openY, closeY);
    const bodyHeight = Math.max(Math.abs(closeY - openY), 1.5);
    const centerX = x + width / 2;

    return (
      <g>
        {/* High-Low Wick */}
        <line
          x1={centerX}
          y1={highY}
          x2={centerX}
          y2={lowY}
          stroke={color}
          strokeWidth={1.2}
        />
        {/* Open-Close Candle Body */}
        <rect
          x={candleX}
          y={bodyY}
          width={candleWidth}
          height={bodyHeight}
          fill={color}
          stroke={color}
          strokeWidth={1}
          rx={0.5}
        />
      </g>
    );
  };

  return (
    <div className="bg-[#12161C] border border-[#1E2329] rounded-2xl flex flex-col overflow-hidden h-full select-none">
      {/* Top Chart Toolbar */}
      <div className="p-2.5 sm:p-3 border-b border-[#1E2329] bg-[#0B0E11] flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Left: Timeframe selectors & Chart types */}
        <div className="flex items-center space-x-1 sm:space-x-1.5">
          <span className="text-[10px] text-slate-500 font-mono uppercase hidden sm:inline mr-1">Time:</span>
          {timeFrames.map(tf => (
            <button
              key={tf}
              type="button"
              onClick={() => onChangeTimeFrame(tf)}
              className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-all ${
                timeFrame === tf
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#181A20]'
              }`}
            >
              {tf}
            </button>
          ))}

          <div className="h-4 w-[1px] bg-[#1E2329] mx-1" />

          {/* Chart Type Toggles */}
          <div className="flex items-center bg-[#181A20] rounded-lg p-0.5 border border-[#2B313A]/60">
            <button
              type="button"
              onClick={() => setChartType('candlestick')}
              title="Candlestick Chart"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                chartType === 'candlestick' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Candles
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              title="Price Area Line"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                chartType === 'line' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Line
            </button>
            <button
              type="button"
              onClick={() => setChartType('depth')}
              title="Market Depth"
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                chartType === 'depth' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Depth
            </button>
          </div>
        </div>

        {/* Right: Technical Indicator toggles (MA, Volume) */}
        <div className="flex items-center space-x-2">
          {chartType !== 'depth' && (
            <>
              <button
                type="button"
                onClick={() => setShowMA(!showMA)}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors border ${
                  showMA
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'text-slate-500 border-transparent hover:text-slate-300'
                }`}
              >
                MA(7, 25)
              </button>

              <button
                type="button"
                onClick={() => setShowVolume(!showVolume)}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors border ${
                  showVolume
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                    : 'text-slate-500 border-transparent hover:text-slate-300'
                }`}
              >
                VOL
              </button>
            </>
          )}
        </div>
      </div>

      {/* OHLC Bar Legend & Interactive Metric Strip */}
      {chartType !== 'depth' && (
        <div className="px-3 py-1.5 bg-[#12161C] border-b border-[#1E2329]/60 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
          <div className="flex items-center space-x-2 text-slate-400">
            <span>{activeCandle.time || 'Live'}</span>
            <span>O: <span className="text-slate-200 font-semibold">{formatPrice(activeCandle.open)}</span></span>
            <span>H: <span className="text-slate-200 font-semibold">{formatPrice(activeCandle.high)}</span></span>
            <span>L: <span className="text-slate-200 font-semibold">{formatPrice(activeCandle.low)}</span></span>
            <span>C: <span className={`font-semibold ${isBullish ? 'text-[#0ECB81]' : 'text-[#F6465D]'}`}>{formatPrice(activeCandle.close)}</span></span>
            <span>Change: <span className={`font-semibold ${isBullish ? 'text-[#0ECB81]' : 'text-[#F6465D]'}`}>
              {candleChange >= 0 ? '+' : ''}{formatPrice(candleChange)} ({candleChangePct >= 0 ? '+' : ''}{candleChangePct.toFixed(2)}%)
            </span></span>
          </div>

          {showMA && (
            <div className="flex items-center space-x-3 text-[10px]">
              {activeCandle.ma7 && (
                <span className="text-amber-400 font-medium">
                  MA(7): {formatPrice(activeCandle.ma7)}
                </span>
              )}
              {activeCandle.ma25 && (
                <span className="text-purple-400 font-medium">
                  MA(25): {formatPrice(activeCandle.ma25)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Chart Canvas Area */}
      <div className="flex-1 w-full p-2 min-h-[320px] sm:min-h-[380px] relative">
        {chartType === 'candlestick' && (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={candleData}
              onMouseMove={(e: any) => {
                if (e && e.activePayload && e.activePayload[0]) {
                  setHoveredCandle(e.activePayload[0].payload);
                }
              }}
              onMouseLeave={() => setHoveredCandle(null)}
              margin={{ top: 10, right: 55, left: 0, bottom: 5 }}
            >
              <XAxis
                dataKey="time"
                stroke="#475569"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: '#1E2329' }}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[minPrice, maxPrice]}
                orientation="right"
                stroke="#475569"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: '#1E2329' }}
                tickFormatter={(val) => formatPrice(val)}
              />
              <Tooltip
                content={() => null} // Handled by top legend
              />

              {/* Reference line for current market price */}
              <ReferenceLine
                y={currentPair.lastPrice}
                stroke={currentPair.change24hPercent >= 0 ? '#0ECB81' : '#F6465D'}
                strokeDasharray="3 3"
                strokeWidth={1}
              />

              {/* Custom Candlestick renderer */}
              <Bar
                dataKey="close"
                shape={<CustomCandleBar />}
                isAnimationActive={false}
              />

              {/* Moving Averages */}
              {showMA && (
                <>
                  <Line
                    type="monotone"
                    dataKey="ma7"
                    stroke="#F59E0B"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ma25"
                    stroke="#A855F7"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}

        {chartType === 'line' && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={candleData}
              onMouseMove={(e: any) => {
                if (e && e.activePayload && e.activePayload[0]) {
                  setHoveredCandle(e.activePayload[0].payload);
                }
              }}
              onMouseLeave={() => setHoveredCandle(null)}
              margin={{ top: 10, right: 55, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ECB81" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0ECB81" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="time"
                stroke="#475569"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: '#1E2329' }}
              />
              <YAxis
                domain={[minPrice, maxPrice]}
                orientation="right"
                stroke="#475569"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: '#1E2329' }}
                tickFormatter={(val) => formatPrice(val)}
              />
              <Tooltip content={() => null} />
              <Area
                type="monotone"
                dataKey="close"
                stroke="#0ECB81"
                strokeWidth={2}
                fill="url(#priceGradient)"
                isAnimationActive={false}
              />
              {showMA && (
                <>
                  <Line
                    type="monotone"
                    dataKey="ma7"
                    stroke="#F59E0B"
                    strokeWidth={1.2}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="ma25"
                    stroke="#A855F7"
                    strokeWidth={1.2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </>
              )}
            </AreaChart>
          </ResponsiveContainer>
        )}

        {chartType === 'depth' && (
          <div className="w-full h-full flex flex-col">
            <div className="text-center text-slate-400 text-xs font-mono mb-2 flex items-center justify-center space-x-6">
              <span className="flex items-center text-[#0ECB81]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0ECB81] mr-1.5" />
                Cumulative Bids (Buy Support)
              </span>
              <span className="flex items-center text-[#F6465D]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F6465D] mr-1.5" />
                Cumulative Asks (Sell Wall)
              </span>
            </div>
            <ResponsiveContainer width="100%" height="90%">
              <AreaChart data={depthData} margin={{ top: 10, right: 45, left: 10, bottom: 5 }}>
                <defs>
                  <linearGradient id="bidDepth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ECB81" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0ECB81" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="askDepth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F6465D" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#F6465D" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="price" stroke="#475569" fontSize={10} tickFormatter={(val) => formatPrice(val)} />
                <YAxis orientation="right" stroke="#475569" fontSize={10} />
                <Area type="stepAfter" dataKey="bidVolume" stroke="#0ECB81" strokeWidth={2} fill="url(#bidDepth)" />
                <Area type="stepAfter" dataKey="askVolume" stroke="#F6465D" strokeWidth={2} fill="url(#askDepth)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Sub-Chart Volume Histogram (Height ~70px) */}
      {showVolume && chartType !== 'depth' && (
        <div className="h-16 px-2 pb-2 bg-[#0E1117] border-t border-[#1E2329]/60">
          <div className="text-[10px] font-mono text-slate-500 pt-1 px-2 flex justify-between">
            <span>Volume: {activeCandle.volume ? activeCandle.volume.toLocaleString() : '0'}</span>
            <span className="text-slate-600">Vol MA(5): 42,850</span>
          </div>
          <ResponsiveContainer width="100%" height="80%">
            <BarChart data={candleData} margin={{ top: 2, right: 55, left: 0, bottom: 0 }}>
              <YAxis orientation="right" hide />
              <Bar
                dataKey="volume"
                fill="#0ECB81"
                shape={(props: any) => {
                  const { x, y, width, height, payload } = props;
                  const color = payload.close >= payload.open ? '#0ECB81' : '#F6465D';
                  return <rect x={x} y={y} width={Math.max(width * 0.7, 2)} height={height} fill={color} opacity={0.65} />;
                }}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
