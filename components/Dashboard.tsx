import React, { useMemo } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { Transaction, AccountType } from '../types';
import { 
  ArrowUpRight, ArrowDownRight, MoreHorizontal, Cloud, ArrowLeftRight, 
  LayoutGrid, BarChart3, PieChart as PieIcon, CreditCard, ChevronDown,
  ExternalLink, Wallet, ShoppingCart, DollarSign
} from 'lucide-react';

interface DashboardProps {
  data: Transaction[];
}

// --- SUB-COMPONENTS ---

// 1. Top Sparkline Card
const KpiCard = ({ title, value, change, isPositive, dataKey, chartData, color }: any) => {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between h-full">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-slate-800 font-bold text-lg">{title}</h3>
          <div className="flex items-center gap-2 mt-1">
             <span className="text-2xl font-bold text-slate-900">{value}</span>
             <span className={`text-xs font-bold px-1.5 py-0.5 rounded flex items-center gap-1 ${isPositive ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {change}%
             </span>
          </div>
        </div>
        <div className="bg-gray-50 p-1 rounded-md border border-gray-100 cursor-pointer">
           <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
             Monthly <ChevronDown className="w-3 h-3" />
           </span>
        </div>
      </div>

      <div className="h-24 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Area 
              type="monotone" 
              dataKey={dataKey} 
              stroke={color} 
              fill={`url(#gradient-${color})`} 
              strokeWidth={3}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      <button className="w-full mt-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
        View More
      </button>
    </div>
  );
};

// 2. Status / Balance Card (Top Right)
const BalanceCard = ({ balance }: { balance: string }) => (
  <div className="flex flex-col gap-6 h-full">
     {/* Cloud Storage / Status Widget */}
     <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex-1 flex flex-col justify-center">
         <div className="flex justify-between items-start mb-2">
            <div className="p-3 bg-slate-800 rounded-xl text-white">
               <Cloud className="w-6 h-6" />
            </div>
            <div className="p-2 hover:bg-slate-100 rounded-full cursor-pointer">
               <MoreHorizontal className="w-5 h-5 text-slate-400" />
            </div>
         </div>
         <div className="mt-4">
             <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                 <div className="h-full bg-red-500 w-[20%]"></div>
                 <div className="h-full bg-amber-400 w-[15%]"></div>
                 <div className="h-full bg-slate-400 w-[15%]"></div>
                 <div className="h-full bg-emerald-400 w-[50%]"></div>
             </div>
             <p className="text-xs text-slate-400 mt-2 text-right">System Status: Optimal</p>
         </div>
     </div>

     {/* Available Balance */}
     <div className="bg-gradient-to-br from-slate-200 to-slate-300 p-5 rounded-2xl shadow-inner flex justify-between items-center relative overflow-hidden">
         <div className="relative z-10">
            <p className="text-slate-500 text-sm font-medium mb-1">Available Balance</p>
            <h3 className="text-3xl font-bold text-slate-800">{balance}</h3>
         </div>
         <button className="bg-blue-900 text-white p-3 rounded-xl shadow-lg hover:bg-blue-800 transition-colors relative z-10">
             <ArrowLeftRight className="w-6 h-6" />
         </button>
         {/* Decoration */}
         <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-white opacity-20 rounded-full blur-xl"></div>
     </div>
  </div>
);

// 3. Side Stats Row (Right of Main Chart)
const StatRow = ({ label, value, change, icon: Icon }: any) => (
   <div className="flex items-center justify-between py-4 border-b border-slate-50 last:border-0">
       <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-50 rounded-xl text-slate-500">
             <Icon className="w-5 h-5" />
          </div>
          <div>
             <p className="text-xs text-slate-400 font-medium">{label}</p>
             <h4 className="text-slate-800 font-bold">{value}</h4>
          </div>
       </div>
       <div className={`text-xs font-bold ${change > 0 ? 'text-emerald-500' : 'text-red-500'} flex items-center gap-0.5`}>
          {change > 0 ? '↗' : '↘'} {Math.abs(change)}%
       </div>
   </div>
);


export const Dashboard: React.FC<DashboardProps> = ({ data }) => {
  
  // --- DYNAMIC DATA PROCESSING ---
  const analytics = useMemo(() => {
     const monthlyStats: Record<string, { revenue: number, expenses: number, profit: number, count: number, name: string }> = {};
     const categoryStats: Record<string, number> = {};
     let totalRevenue = 0;
     let totalExpenses = 0;
     let totalAssets = 0;
     let totalLiabilities = 0;

     data.forEach(t => {
        const date = new Date(t.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthName = date.toLocaleString('default', { month: 'short' });
        
        if (!monthlyStats[monthKey]) {
            monthlyStats[monthKey] = { revenue: 0, expenses: 0, profit: 0, count: 0, name: monthName };
        }
        
        monthlyStats[monthKey].count += 1;

        if (t.accountType === AccountType.REVENUE) {
            const val = t.credit - t.debit;
            monthlyStats[monthKey].revenue += val;
            monthlyStats[monthKey].profit += val;
            totalRevenue += val;
            
            // Pie chart expenses usually, but let's do revenue by category for the pie
            // Or Expenses by category? The screenshot says "Project Overview" which looks like a pie.
            // Let's do Expenses for the Pie to balance the dashboard.
        } else if (t.accountType === AccountType.EXPENSE) {
            const val = t.debit - t.credit;
            monthlyStats[monthKey].expenses += val;
            monthlyStats[monthKey].profit -= val;
            totalExpenses += val;
            categoryStats[t.category] = (categoryStats[t.category] || 0) + val;
        } else if (t.accountType === AccountType.ASSET) {
            totalAssets += (t.debit - t.credit);
        } else if (t.accountType === AccountType.LIABILITY) {
            totalLiabilities += (t.credit - t.debit);
        }
     });

     // Convert to array and sort by date
     const chartData = Object.entries(monthlyStats)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([key, val]) => ({
            name: val.name, // "Jan"
            fullDate: key,
            Revenue: val.revenue,
            Expenses: val.expenses,
            "Net Profit": val.profit,
            Count: val.count,
            // Mocking some extra data for visuals
            Visitors: val.count * 12 + Math.floor(Math.random() * 50) 
        }));

     // Pie Data
     const pieColors = ['#3b82f6', '#8b5cf6', '#64748b', '#94a3b8', '#cbd5e1'];
     const pieData = Object.entries(categoryStats)
        .map(([name, value], idx) => ({ name, value, color: pieColors[idx % pieColors.length] }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);

     // Recent Payments (Transactions)
     const recentTx = [...data]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 4);

     return {
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
        availableBalance: totalAssets - totalLiabilities,
        chartData,
        pieData,
        recentTx
     };
  }, [data]);

  const formatCurrency = (val: number) => `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  const formatK = (val: number) => `$${(val / 1000).toFixed(1)}k`;

  return (
    <div className="p-2 md:p-6 space-y-6 max-w-[1600px] mx-auto font-sans bg-slate-50/50">
      
      {/* --- ROW 1: KPI CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 h-[220px]">
        {/* Card 1: New Orders (Revenue) */}
        <KpiCard 
           title="Total Revenue" 
           value={formatK(analytics.totalRevenue)}
           change={30.6}
           isPositive={true}
           chartData={analytics.chartData}
           dataKey="Revenue"
           color="#3b82f6" // Blue
        />
        {/* Card 2: New Users (Volume) */}
        <KpiCard 
           title="Transactions" 
           value={data.length.toLocaleString()}
           change={12.5}
           isPositive={true}
           chartData={analytics.chartData}
           dataKey="Count"
           color="#22c55e" // Green
        />
        {/* Card 3: Visitors (Expenses) */}
        <KpiCard 
           title="Total Expenses" 
           value={formatK(analytics.totalExpenses)}
           change={-5.2} // Mock negative is good for expenses? Let's assume standard trend.
           isPositive={false}
           chartData={analytics.chartData}
           dataKey="Expenses"
           color="#f59e0b" // Amber
        />
        {/* Card 4: Balance */}
        <BalanceCard balance={formatCurrency(analytics.availableBalance)} />
      </div>

      {/* --- ROW 2: MAIN CHART SECTION --- */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          {/* Tabs */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b border-slate-50 pb-4">
              <div className="flex space-x-6 text-sm font-medium text-slate-500">
                  <button className="text-blue-600 border-b-2 border-blue-600 pb-4 -mb-4 px-2">Overview</button>
                  <button className="hover:text-slate-800 transition-colors pb-4 -mb-4 px-2">Marketing</button>
                  <button className="hover:text-slate-800 transition-colors pb-4 -mb-4 px-2">Project</button>
                  <button className="hover:text-slate-800 transition-colors pb-4 -mb-4 px-2">Order</button>
              </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Left: Bar Chart */}
              <div className="lg:col-span-3 h-[350px]">
                  <div className="flex justify-between items-center mb-4">
                     <div className="flex items-center gap-4 text-xs font-medium">
                        <div className="flex items-center gap-2">
                           <span className="w-3 h-3 bg-blue-600 rounded-sm"></span> Net Profit
                        </div>
                        <div className="flex items-center gap-2">
                           <span className="w-3 h-3 bg-blue-300 rounded-sm"></span> Revenue
                        </div>
                     </div>
                     <div className="flex gap-2">
                         <button className="p-1.5 border border-slate-200 rounded text-slate-500 hover:bg-slate-50"><ExternalLink className="w-4 h-4" /></button>
                         <button className="p-1.5 border border-slate-200 rounded text-slate-500 hover:bg-slate-50"><MoreHorizontal className="w-4 h-4" /></button>
                     </div>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.chartData} barSize={20}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis 
                              dataKey="name" 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{ fill: '#64748b', fontSize: 12 }} 
                              dy={10}
                          />
                          <YAxis 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{ fill: '#64748b', fontSize: 12 }} 
                          />
                          <Tooltip 
                              cursor={{ fill: '#f8fafc' }}
                              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                          />
                          <Bar dataKey="Net Profit" fill="#2563eb" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="Revenue" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                      </BarChart>
                  </ResponsiveContainer>
              </div>

              {/* Right: Stats List */}
              <div className="lg:col-span-1 border-l border-slate-50 pl-0 lg:pl-8 flex flex-col justify-center">
                  <StatRow label="Total Sales" value={analytics.chartData.reduce((a, b) => a + b.Count, 0)} change={-10.6} icon={BarChart3} />
                  <StatRow label="Revenue" value={formatK(analytics.totalRevenue)} change={30.6} icon={Wallet} />
                  <StatRow label="Total Expenses" value={formatK(analytics.totalExpenses)} change={-5.0} icon={ShoppingCart} />
                  <StatRow label="Ads Spent" value="$2,500" change={10.6} icon={DollarSign} />
              </div>
          </div>
      </div>

      {/* --- ROW 3: BOTTOM PANELS --- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* 1. Income Chart (Left) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
              <div className="flex justify-between items-start mb-4">
                 <div>
                    <div className="p-2 bg-slate-50 rounded-lg inline-block mb-2">
                       <DollarSign className="w-5 h-5 text-slate-500" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">{formatCurrency(analytics.totalRevenue)}</h3>
                    <p className="text-sm text-slate-500">Income</p>
                 </div>
                 <button className="text-slate-400 hover:text-slate-600"><MoreHorizontal className="w-5 h-5" /></button>
              </div>
              <div className="flex-1 min-h-[150px]">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.chartData.slice(-8)}>
                       <Bar dataKey="Revenue" fill="#86efac" radius={[2, 2, 0, 0]} />
                    </BarChart>
                 </ResponsiveContainer>
              </div>
          </div>

          {/* 2. Project Overview Pie (Center) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
             <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold text-slate-800">Expense Distribution</h3>
                 <button className="text-slate-400"><MoreHorizontal className="w-5 h-5" /></button>
             </div>
             <div className="h-[250px] relative">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                       <Pie 
                         data={analytics.pieData} 
                         dataKey="value" 
                         innerRadius={60} 
                         outerRadius={80} 
                         paddingAngle={5}
                         stroke="none"
                       >
                         {analytics.pieData.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.color} />
                         ))}
                       </Pie>
                       <Tooltip formatter={(val: number) => formatCurrency(val)} />
                       <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                 </ResponsiveContainer>
                 {/* Center Text */}
                 <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-8">
                     <div className="text-center">
                         <span className="block text-2xl font-bold text-slate-800">
                             {((analytics.pieData[0]?.value / analytics.totalExpenses) * 100).toFixed(0)}%
                         </span>
                         <span className="text-[10px] text-slate-400 uppercase">Top Category</span>
                     </div>
                 </div>
             </div>
          </div>

          {/* 3. Payment History (Right) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
             <div className="flex justify-between items-center mb-6">
                 <h3 className="font-bold text-slate-800">Recent Transactions</h3>
                 <button className="text-slate-400"><MoreHorizontal className="w-5 h-5" /></button>
             </div>
             
             <div className="flex-1 space-y-5">
                 {analytics.recentTx.map(tx => (
                    <div key={tx.id} className="flex items-center justify-between group cursor-pointer">
                        <div className="flex items-center gap-3">
                           <div className={`p-2 rounded-full ${tx.credit > 0 ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                               {tx.credit > 0 ? <CreditCard className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                           </div>
                           <div>
                              <p className="text-sm font-bold text-slate-800 group-hover:text-blue-600 transition-colors">{tx.account}</p>
                              <p className="text-xs text-slate-400">{tx.date}</p>
                           </div>
                        </div>
                        <div className="text-right">
                           <p className={`text-sm font-bold ${tx.credit > 0 ? 'text-slate-800' : 'text-slate-800'}`}>
                              {tx.credit > 0 ? '+' : '-'}{formatCurrency(tx.credit || tx.debit)}
                           </p>
                           <p className={`text-[10px] font-bold ${tx.credit > 0 ? 'text-emerald-500' : 'text-red-400'}`}>
                              {tx.credit > 0 ? 'Income' : 'Expense'}
                           </p>
                        </div>
                        <button className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-slate-600">
                           <MoreHorizontal className="w-4 h-4" />
                        </button>
                    </div>
                 ))}
             </div>

             <button className="w-full mt-6 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                View All Transactions
             </button>
          </div>
      </div>

    </div>
  );
};