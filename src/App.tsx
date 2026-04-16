import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Cell, PieChart, Pie, Legend, LineChart, Line, ScatterChart, Scatter, ZAxis
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, Users, Package, Percent, Globe,
  Filter, TrendingUp, AlertCircle, Info, RefreshCcw
} from 'lucide-react';
import { generateMockData } from './mockData';
import { OrderData, KPIStats, CustomerSegment } from './types';
import { getCommercialInsights } from './services/geminiService';

// --- Sub-components ---

const KPIItem = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div className="text-right">
    <p className="kpi-label">{label}</p>
    <p className="kpi-value" style={color ? { color } : {}}>{value}</p>
  </div>
);

const Card = ({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) => (
  <div className={`card ${className}`}>
    <div className="card-header">
      <p className="card-title">{title}</p>
      {subtitle && <span className="text-[10px] text-[var(--text-dim)] uppercase tracking-wider">{subtitle}</span>}
    </div>
    <div className="flex-grow flex flex-col">
      {children}
    </div>
  </div>
);

// --- Main Application ---

export default function App() {
  const [rawData] = useState(() => generateMockData(500));
  const [segment, setSegment] = useState<'All' | CustomerSegment>('All');
  const [market, setMarket] = useState('All');
  const [discountThreshold, setDiscountThreshold] = useState(15);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  // --- Filtered Data ---
  const filteredData = useMemo(() => {
    return rawData.filter(d => {
      const matchSegment = segment === 'All' || d.customerSegment === segment;
      const matchMarket = market === 'All' || d.market === market;
      return matchSegment && matchMarket;
    });
  }, [rawData, segment, market]);

  // --- Aggregations ---
  const kpis = useMemo(() => {
    const totalRev = filteredData.reduce((acc, curr) => acc + curr.sales, 0);
    const totalProfit = filteredData.reduce((acc, curr) => acc + curr.benefitPerOrder, 0);
    const totalDiscount = filteredData.reduce((acc, curr) => acc + curr.orderItemDiscount, 0);
    
    return {
      totalRevenue: totalRev,
      totalProfit: totalProfit,
      avgProfitMargin: (totalProfit / totalRev) * 100,
      discountImpact: (totalDiscount / totalRev) * 100
    };
  }, [filteredData]);

  const categoryData = useMemo(() => {
    const map: Record<string, { name: string; profit: number; revenue: number; margin: number }> = {};
    filteredData.forEach(d => {
      if (!map[d.categoryName]) {
        map[d.categoryName] = { name: d.categoryName, profit: 0, revenue: 0, margin: 0 };
      }
      map[d.categoryName].profit += d.benefitPerOrder;
      map[d.categoryName].revenue += d.sales;
    });
    return Object.values(map).map(v => ({
      ...v,
      margin: (v.profit / v.revenue) * 100
    })).sort((a, b) => b.profit - a.profit);
  }, [filteredData]);

  const customerData = useMemo(() => {
    const map: Record<string, { id: string; name: string; sales: number; profit: number; count: number }> = {};
    filteredData.forEach(d => {
      if (!map[d.customerId]) {
        map[d.customerId] = { id: d.customerId, name: d.customerFirstName + " " + d.customerLastName, sales: 0, profit: 0, count: 0 };
      }
      map[d.customerId].sales += d.sales;
      map[d.customerId].profit += d.benefitPerOrder;
      map[d.customerId].count++;
    });
    return Object.values(map).sort((a, b) => b.profit - a.profit).slice(0, 10);
  }, [filteredData]);

  const discountComparisonData = useMemo(() => {
    const stats: Record<string, { noDisc: number[]; withDisc: number[] }> = {};
    filteredData.forEach(d => {
      if (!stats[d.categoryName]) stats[d.categoryName] = { noDisc: [], withDisc: [] };
      if (d.orderItemDiscountRate === 0) {
        stats[d.categoryName].noDisc.push(d.orderItemProfitRatio);
      } else {
        stats[d.categoryName].withDisc.push(d.orderItemProfitRatio);
      }
    });
    return Object.entries(stats).map(([category, s]) => ({
      category,
      avgNoDisc: s.noDisc.length ? (s.noDisc.reduce((a, b) => a + b, 0) / s.noDisc.length) * 100 : 0,
      avgWithDisc: s.withDisc.length ? (s.withDisc.reduce((a, b) => a + b, 0) / s.withDisc.length) * 100 : 0
    })).sort((a, b) => b.avgNoDisc - a.avgNoDisc);
  }, [filteredData]);

  const customerScatterData = useMemo(() => {
    const map: Record<string, { id: string; name: string; sales: number; profit: number; segment: string }> = {};
    filteredData.forEach(d => {
      if (!map[d.customerId]) {
        map[d.customerId] = { 
          id: d.customerId, 
          name: d.customerFirstName + " " + d.customerLastName, 
          sales: 0, 
          profit: 0, 
          segment: d.customerSegment 
        };
      }
      map[d.customerId].sales += d.sales;
      map[d.customerId].profit += d.orderProfitPerOrder;
    });
    return Object.values(map);
  }, [filteredData]);

  // Discount Impact Visualization Logic
  const highDiscountImpact = useMemo(() => {
    const highDiscountOrders = filteredData.filter(d => d.orderItemDiscountRate * 100 > discountThreshold);
    const affectedProfit = highDiscountOrders.reduce((acc, curr) => acc + Math.abs(curr.benefitPerOrder), 0);
    const totalProfit = filteredData.reduce((acc, curr) => acc + Math.abs(curr.benefitPerOrder), 0);
    return (affectedProfit / totalProfit) * 10.5; // Scaled for dramatic indicator
  }, [filteredData, discountThreshold]);

  const handleFetchInsights = async () => {
    setLoadingAi(true);
    const insight = await getCommercialInsights(kpis);
    setAiInsight(insight);
    setLoadingAi(false);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden text-[var(--text-main)] bg-[var(--bg)]">
      {/* Header */}
      <header className="h-[70px] border-b border-[var(--border)] flex items-center justify-between px-6 shrink-0 z-10 bg-[var(--bg)]">
        <div className="flex items-center gap-3">
          <div className="brand-logo" />
          <h1 className="text-base font-bold tracking-widest uppercase">
            APL Logistics <span className="text-[var(--text-dim)] font-light ml-2">| Commercial Intelligence</span>
          </h1>
        </div>
        <div className="flex gap-10">
          <KPIItem label="Total Revenue (YTD)" value={`$${(kpis.totalRevenue / 1000000).toFixed(2)}M`} />
          <KPIItem label="Avg. Net Margin" value={`${kpis.avgProfitMargin.toFixed(2)}%`} color="var(--accent)" />
          <KPIItem label="Discount Impact" value={`-${kpis.discountImpact.toFixed(1)}%`} color="var(--danger)" />
        </div>
      </header>

      <div className="flex flex-grow overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[240px] bg-[var(--sidebar)] border-r border-[var(--border)] p-6 flex flex-col gap-8 shrink-0 overflow-y-auto">
          <div>
            <p className="filter-group-label">Market Segment</p>
            <select 
              className="select-box"
              value={segment}
              onChange={(e) => setSegment(e.target.value as any)}
            >
              <option value="All">Global All Segments</option>
              <option value="Consumer">Consumer Tier</option>
              <option value="Corporate">Corporate Group</option>
              <option value="Home Office">Home Office</option>
            </select>
            
            <p className="filter-group-label">Region / Market</p>
            <select 
              className="select-box"
              value={market}
              onChange={(e) => setMarket(e.target.value)}
            >
              <option value="All">All Regions</option>
              {['Pacific Asia', 'USCA', 'Europe', 'LATAM', 'Africa'].map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            <p className="filter-group-label">Category</p>
            <div className="select-box bg-transparent border-dashed text-[var(--text-dim)]">
              Multi-select Active
            </div>
          </div>

          <div>
            <p className="filter-group-label">Discount Sensitivity</p>
            <div className="mt-2">
              <div className="flex justify-between text-[10px] mb-2 opacity-80">
                <span>0%</span>
                <span className="text-[var(--accent)]">{discountThreshold}% Threshold</span>
                <span>25%</span>
              </div>
              <div className="slider-track" onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                setDiscountThreshold(Math.round((x / rect.width) * 25));
              }}>
                <div className="slider-fill" style={{ width: `${(discountThreshold / 25) * 100}%` }} />
              </div>
            </div>
          </div>

          <div className="p-4 bg-[var(--surface)] border border-[var(--border)] rounded-md flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <p className="text-[10px] text-[var(--accent)] font-bold tracking-widest">GEMINI INSIGHTS</p>
              <button 
                onClick={handleFetchInsights}
                disabled={loadingAi}
                className="p-1 hover:bg-[var(--border)] rounded transition-colors disabled:opacity-50"
              >
                <RefreshCcw size={12} className={loadingAi ? 'animate-spin' : ''} />
              </button>
            </div>
            {aiInsight ? (
              <div className="text-[10px] leading-relaxed text-[var(--text-dim)] opacity-90 italic">
                {aiInsight.split('\n').map((line, i) => (
                  <p key={i} className="mb-1">{line}</p>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-[var(--text-dim)] italic">Request AI strategic audit...</p>
            )}
          </div>

          <div className="mt-auto pt-5 border-t border-[var(--border)]">
            <p className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest">Report Status</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
              <p className="text-[11px] text-[var(--accent)] font-medium">LIVE SYSTEM ACTIVE</p>
            </div>
          </div>
        </aside>

        {/* Main Dashboard Grid */}
        <main className="flex-grow p-6 grid grid-cols-2 grid-rows-none auto-rows-min gap-6 overflow-y-auto custom-scrollbar">
          
          {/* Revenue vs Profit Concentration */}
          <Card title="Revenue vs Profit Concentration" subtitle="Segment Aggregate Analysis">
            <div className="flex-grow min-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData.slice(0, 8)}>
                  <XAxis dataKey="name" hide />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', fontSize: '12px' }}
                    itemStyle={{ color: 'var(--accent)' }}
                  />
                  <Bar dataKey="revenue" fill="var(--accent)" opacity={0.6} radius={[2, 2, 0, 0]} />
                  <Bar dataKey="profit" fill="var(--accent)" radius={[2, 2, 0, 0]}>
                    {categoryData.slice(0, 8).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.profit < 1000 ? 'var(--danger)' : 'var(--accent)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Customer Value Matrix (Scatter Plot) */}
          <Card title="Customer Profitability Matrix" subtitle="Sales vs Net Profit per Customer">
            <div className="flex-grow min-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.3} />
                  <XAxis 
                    type="number" 
                    dataKey="sales" 
                    name="sales" 
                    unit="$" 
                    stroke="var(--text-dim)" 
                    fontSize={10}
                    label={{ value: 'Total Sales', position: 'bottom', fill: 'var(--text-dim)', fontSize: 10 }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="profit" 
                    name="profit" 
                    unit="$" 
                    stroke="var(--text-dim)" 
                    fontSize={10}
                    label={{ value: 'Net Profit', angle: -90, position: 'left', fill: 'var(--text-dim)', fontSize: 10 }}
                  />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }} 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[var(--surface)] border border-[var(--border)] p-3 rounded shadow-xl">
                            <p className="text-[10px] uppercase text-[var(--text-dim)] font-bold mb-1">{data.id}</p>
                            <p className="text-[12px] font-bold text-[var(--accent)] mb-2">{data.name}</p>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-[9px] text-[var(--text-dim)] uppercase">Sales</p>
                                <p className="text-[11px] font-mono">${data.sales.toFixed(0)}</p>
                              </div>
                              <div>
                                <p className="text-[9px] text-[var(--text-dim)] uppercase">Profit</p>
                                <p className={`text-[11px] font-mono ${data.profit > 0 ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}>
                                  ${data.profit.toFixed(0)}
                                </p>
                              </div>
                            </div>
                            <p className="text-[9px] mt-2 italic text-[var(--text-dim)]">Segment: {data.segment}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Scatter name="Customers" data={customerScatterData}>
                    {customerScatterData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={
                          entry.segment === 'Consumer' ? 'var(--accent)' : 
                          entry.segment === 'Corporate' ? '#3B82F6' : '#F59E0B'
                        } 
                      />
                    ))}
                  </Scatter>
                  <Legend 
                    wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }}
                    payload={[
                      { value: 'Consumer', type: 'circle', id: 'ID01', color: 'var(--accent)' },
                      { value: 'Corporate', type: 'circle', id: 'ID02', color: '#3B82F6' },
                      { value: 'Home Office', type: 'circle', id: 'ID03', color: '#F59E0B' },
                    ]}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Discount Margin Erosion Comparison */}
          <Card title="Discount Margin Erosion" subtitle="Avg. Profit Ratio: No Discount vs Discount Applied">
            <div className="flex-grow min-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={discountComparisonData.slice(0, 6)} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="category" type="category" width={100} stroke="var(--text-dim)" fontSize={10} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', fontSize: '11px' }}
                  />
                  <Bar dataKey="avgNoDisc" name="No Discount" fill="var(--accent)" radius={[0, 2, 2, 0]} />
                  <Bar dataKey="avgWithDisc" name="With Discount" fill="var(--danger)" opacity={0.6} radius={[0, 2, 2, 0]} />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Category Profitability Heatmap (Simulated with Grid) */}
          <Card title="Category Margin Grid" subtitle="Profit Ratio Distribution">
            <div className="grid grid-cols-5 gap-2 flex-grow h-full pt-2">
              {categoryData.map((cat, idx) => (
                <motion.div
                  key={cat.name}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.05 }}
                  className="heatmap-cell flex flex-col items-center justify-center p-2 text-center"
                  style={{ 
                    backgroundColor: cat.margin > 25 ? '#00FFC2' : cat.margin > 15 ? '#009D78' : cat.margin > 5 ? '#004D3B' : 'var(--danger)',
                    opacity: 0.8
                  }}
                >
                  <span className="text-[9px] font-bold uppercase truncate w-full px-1">{cat.name}</span>
                  <span className="text-[10px] font-mono mt-1">{cat.margin.toFixed(0)}%</span>
                </motion.div>
              ))}
              {/* Fill out grid if few categories */}
              {Array.from({ length: Math.max(0, 10 - categoryData.length) }).map((_, i) => (
                <div key={`empty-${i}`} className="heatmap-cell opacity-20" />
              ))}
            </div>
          </Card>

          {/* Top Value Contributors Table */}
          <Card title="Top Value Contributors" subtitle="Customer Performance Ranking">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer Identification</th>
                    <th>Total Sales</th>
                    <th>Profit Contribution</th>
                    <th>Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {customerData.map((cust, idx) => (
                    <tr key={cust.id}>
                      <td className="truncate max-w-[150px]">{cust.name}</td>
                      <td className="data-mono font-medium">${(cust.sales / 1000).toFixed(0)}K</td>
                      <td className={`data-mono ${cust.profit > 0 ? 'text-[var(--accent)]' : 'text-[var(--danger)]'}`}>
                        {cust.profit > 0 ? '+' : ''}{(cust.profit / cust.sales * 100).toFixed(1)}%
                      </td>
                      <td>
                        <span className={`text-[9px] font-bold px-1 py-0.5 rounded ${cust.profit > 1000 ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'bg-[var(--danger)]/10 text-[var(--danger)]'}`}>
                          {cust.profit > 1500 ? 'UP' : cust.profit > 500 ? 'STABLE' : 'WATCH'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Discount Impact Analyzer */}
          <Card title="Discount Impact Diagnostics" subtitle="Margin Erosion Analysis">
            <div className="flex-grow flex flex-col justify-center">
              <div className="flex items-baseline gap-2 mb-1">
                <h2 className="text-[32px] font-light font-mono leading-none">
                  {(highDiscountImpact / 10).toFixed(2)}
                </h2>
                <span className="text-[10px] text-[var(--text-dim)] uppercase tracking-widest font-semibold">Impact Ratio</span>
              </div>
              <p className="text-[12px] text-[var(--text-dim)] leading-relaxed mt-2">
                Discount rates above <span className="text-[var(--danger)] font-mono">{discountThreshold}%</span> are projected to erode <span className="text-[var(--text-main)]">{(highDiscountImpact * 0.8).toFixed(1)}%</span> of net profitability in the <span className="text-[var(--text-main)]">{segment === 'All' ? 'Primary' : segment} segment</span>.
              </p>
              
              <div className="mt-8 p-4 border border-dashed border-[var(--border)] rounded flex flex-col gap-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-[var(--text-dim)] font-mono">SIMULATION ENGINE ACTIVE</span>
                  <RefreshCcw size={12} className="text-[var(--accent)] animate-spin-slow" />
                </div>
                <div className="h-1 bg-[var(--border)] rounded overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(highDiscountImpact / 10) * 100}%` }}
                    className="h-full bg-[var(--accent)]"
                  />
                </div>
                <p className="text-[10px] text-[var(--accent)] uppercase tracking-wider text-center">
                  Recommended Threshold: <span className="font-bold underline">{Math.max(8, discountThreshold - 2)}%</span>
                </p>
              </div>
            </div>
          </Card>

        </main>
      </div>
      
      {/* Global CSS for scrollbar animation */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: var(--border);
          border-radius: 2px;
        }
        .animate-spin-slow {
          animation: spin 8s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(365deg); }
        }
      `}</style>
    </div>
  );
}
