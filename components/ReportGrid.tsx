import React, { useState, useMemo } from 'react';
import { GridColumn } from '../types';
import { ChevronDown, ChevronRight, ArrowUp, ArrowDown, Filter, Layers, Download, Printer, Settings, X } from 'lucide-react';

interface ReportGridProps<T> {
  data: T[];
  columns: GridColumn<T>[];
  title: string;
}

// Helper to format currency
const formatCurrency = (val: number) => 
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

export const ReportGrid = <T extends { id: string } & Record<string, any>>({ data, columns, title }: ReportGridProps<T>) => {
  const [groupBy, setGroupBy] = useState<keyof T | null>(null);
  const [sortField, setSortField] = useState<keyof T | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [filterText, setFilterText] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [isDense, setIsDense] = useState(true);

  // 1. Filter Data
  const filteredData = useMemo(() => {
    if (!filterText) return data;
    const lower = filterText.toLowerCase();
    return data.filter(item => 
      Object.values(item).some(val => 
        String(val).toLowerCase().includes(lower)
      )
    );
  }, [data, filterText]);

  // 2. Sort Data
  const sortedData = useMemo(() => {
    if (!sortField) return filteredData;
    return [...filteredData].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortField, sortDirection]);

  // 3. Group Data
  const groupedData: Record<string, T[]> = useMemo(() => {
    if (!groupBy) return { 'All': sortedData };
    
    const groups: Record<string, T[]> = {};
    sortedData.forEach(item => {
      const key = String(item[groupBy]);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return groups;
  }, [sortedData, groupBy]);

  const handleSort = (field: keyof T) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const toggleGroup = (groupKey: string) => {
    const newSet = new Set(expandedGroups);
    if (newSet.has(groupKey)) {
      newSet.delete(groupKey);
    } else {
      newSet.add(groupKey);
    }
    setExpandedGroups(newSet);
  };

  const expandAll = () => {
    setExpandedGroups(new Set(Object.keys(groupedData)));
  };

  const collapseAll = () => {
    setExpandedGroups(new Set());
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    const headers = columns.map(c => c.header).join(',');
    const rows = sortedData.map(row => columns.map(c => `"${row[c.field]}"`).join(',')).join('\n');
    const csvContent = `data:text/csv;charset=utf-8,${headers}\n${rows}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${title.replace(/\s+/g, '_')}_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Calculate totals for a set of items
  const getTotals = (items: T[]) => {
    const totals: Record<string, number> = {};
    columns.filter(c => c.sum).forEach(col => {
      totals[col.field as string] = items.reduce((sum, item) => sum + (Number(item[col.field]) || 0), 0);
    });
    return totals;
  };

  const grandTotals = useMemo(() => getTotals(filteredData), [filteredData, columns]);

  return (
    <div className="flex flex-col h-full bg-white shadow-md border border-gray-300 rounded-lg overflow-hidden font-sans">
      
      {/* 1. Top Toolbar (Actions) */}
      <div className="bg-gray-50 p-2 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center space-x-3">
           {/* Search */}
           <div className="relative group">
             <Filter className="w-4 h-4 absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500" />
             <input 
               type="text" 
               placeholder="Search records..." 
               className="pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64 transition-all"
               value={filterText}
               onChange={(e) => setFilterText(e.target.value)}
             />
           </div>
           
           <div className="h-6 w-px bg-gray-300 mx-2"></div>

           {/* View Options */}
           <div className="flex items-center space-x-1 bg-white border border-gray-300 rounded-md p-1 shadow-sm">
             <button 
                onClick={() => setIsDense(!isDense)} 
                className={`p-1 rounded hover:bg-gray-100 ${isDense ? 'text-blue-600 bg-blue-50' : 'text-gray-600'}`}
                title="Toggle Density"
             >
                <Settings className="w-4 h-4" />
             </button>
           </div>
        </div>

        <div className="flex items-center space-x-2">
           <button onClick={handleExport} className="flex items-center space-x-1 px-3 py-1.5 text-sm font-medium bg-white border border-gray-300 rounded-md hover:bg-gray-50 text-gray-700 shadow-sm transition-all">
             <Download className="w-4 h-4" /> <span>Export CSV</span>
           </button>
           <button onClick={handlePrint} className="flex items-center space-x-1 px-3 py-1.5 text-sm font-medium bg-slate-800 border border-slate-900 rounded-md hover:bg-slate-700 text-white shadow-sm transition-all">
             <Printer className="w-4 h-4" /> <span>Print Report</span>
           </button>
        </div>
      </div>

      {/* 2. Group Panel (DevExpress Style) */}
      <div className="bg-slate-100 p-2 border-b border-gray-300 flex items-center text-sm no-print">
         <div className="mr-3 font-semibold text-slate-500 flex items-center">
            <Layers className="w-4 h-4 mr-1" /> Grouping:
         </div>
         {groupBy ? (
             <div className="flex items-center space-x-2">
                 <div className="flex items-center bg-white border border-blue-200 text-blue-800 px-3 py-1 rounded-full shadow-sm">
                     <span className="font-medium mr-2">{columns.find(c => c.field === groupBy)?.header}</span>
                     <button onClick={() => { setGroupBy(null); setExpandedGroups(new Set()); }} className="hover:bg-blue-100 rounded-full p-0.5">
                         <X className="w-3 h-3" />
                     </button>
                 </div>
                 <div className="flex space-x-1 ml-4 border-l border-gray-300 pl-4">
                    <button onClick={expandAll} className="text-xs text-blue-600 hover:underline">Expand All</button>
                    <span className="text-gray-300">|</span>
                    <button onClick={collapseAll} className="text-xs text-blue-600 hover:underline">Collapse All</button>
                 </div>
             </div>
         ) : (
             <div className="text-slate-400 italic flex items-center">
                 Select a column header to group by that column
             </div>
         )}
      </div>

      {/* 3. Header for Print */}
      <div className="hidden print-only p-8 mb-4">
          <div className="flex justify-between items-end border-b-2 border-slate-800 pb-4 mb-4">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
                <p className="text-slate-600 mt-1">Generated by AccuReport AI</p>
            </div>
            <div className="text-right">
                <p className="text-sm font-semibold text-slate-500">Date:</p>
                <p className="text-lg text-slate-800">{new Date().toLocaleDateString()}</p>
            </div>
          </div>
      </div>

      {/* 4. The Grid */}
      <div className="flex-1 overflow-auto scrollbar-thin relative bg-white">
        <table className="w-full text-left border-collapse report-table">
          <thead className="bg-slate-50 sticky top-0 z-20 shadow-sm ring-1 ring-slate-200">
            <tr>
              {/* Group Toggle Column Header */}
              {groupBy && <th className="w-10 p-2 bg-slate-100 border-b border-r border-gray-300"></th>}
              
              {columns.map((col) => (
                <th 
                  key={col.field as string}
                  className={`
                    p-3 text-xs font-bold text-slate-600 uppercase tracking-wider border-b border-r border-gray-300 
                    select-none cursor-pointer hover:bg-slate-200 transition-colors relative group
                    ${col.isNumeric ? 'text-right' : ''}
                    ${groupBy === col.field ? 'bg-blue-50 text-blue-700' : ''}
                  `}
                  style={{ width: col.width }}
                >
                  <div className="flex flex-col gap-1">
                      <div 
                        className={`flex items-center gap-1 ${col.isNumeric ? 'justify-end' : 'justify-start'}`}
                        onClick={() => handleSort(col.field)}
                      >
                        {col.header}
                        {sortField === col.field && (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600" /> : <ArrowDown className="w-3 h-3 text-blue-600" />
                        )}
                      </div>
                      
                      {/* Quick Group Button appearing on hover */}
                      <button 
                         onClick={(e) => { e.stopPropagation(); setGroupBy(col.field); setExpandedGroups(new Set()); }}
                         className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 p-1 bg-white border border-gray-300 rounded shadow hover:bg-blue-50 text-xs font-normal normal-case text-gray-600 no-print z-10"
                         title="Group by this column"
                      >
                         Group
                      </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={`text-slate-800 bg-white ${isDense ? 'text-xs' : 'text-sm'}`}>
            {groupBy ? (
              // --- GROUPED VIEW ---
              Object.entries(groupedData).map(([groupKey, items]) => {
                const isExpanded = expandedGroups.has(groupKey);
                // Calculate group sub-totals
                const groupTotals = getTotals(items);

                return (
                  <React.Fragment key={groupKey}>
                    {/* Group Header Row */}
                    <tr 
                        className="bg-slate-100 hover:bg-blue-50 cursor-pointer transition-colors border-b border-gray-300 print-break-inside-avoid" 
                        onClick={() => toggleGroup(groupKey)}
                    >
                      <td className="p-1 border-r border-gray-300 text-center w-10">
                        {isExpanded ? <ChevronDown className="w-4 h-4 inline text-slate-500" /> : <ChevronRight className="w-4 h-4 inline text-slate-500" />}
                      </td>
                      <td colSpan={columns.length} className="p-0">
                         <div className="flex items-center w-full">
                            <div className="p-2 font-bold text-slate-700 flex-1 flex items-center">
                                <span className="bg-white border border-slate-300 px-2 py-0.5 rounded text-xs mr-2 text-slate-500 uppercase">{String(groupBy)}</span>
                                <span className="text-blue-800 mr-2">{groupKey}</span>
                                <span className="text-slate-400 font-normal text-xs">({items.length} items)</span>
                            </div>
                            {/* Render Group Summaries Aligned with Columns - Tricky in <table>, using a separate flex/grid or just a summary row? 
                                Let's put summaries in the group header row on the far right for now to keep it simple but clean.
                            */}
                            <div className="flex pr-4 space-x-6 text-xs font-mono text-slate-600">
                                {columns.filter(c => c.sum).map(col => (
                                    <div key={col.field as string} className="flex flex-col items-end">
                                        <span className="text-[10px] uppercase text-slate-400">{col.header}</span>
                                        <span className="font-bold">{col.format ? col.format(groupTotals[col.field as string]) : groupTotals[col.field as string]}</span>
                                    </div>
                                ))}
                            </div>
                         </div>
                      </td>
                    </tr>
                    
                    {/* Group Items */}
                    {isExpanded && items.map((row) => (
                      <tr key={row.id} className="hover:bg-yellow-50 transition-colors odd:bg-white even:bg-slate-50/50">
                        <td className="border-r border-gray-200 bg-slate-50/30"></td>
                        {columns.map((col) => (
                          <td key={`${row.id}-${String(col.field)}`} className={`p-2 border-b border-r border-gray-200 ${col.isNumeric ? 'text-right font-mono' : ''} ${isDense ? 'py-1' : 'py-2'}`}>
                             {col.format ? col.format(row[col.field]) : row[col.field]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })
            ) : (
              // --- FLAT VIEW ---
              sortedData.map((row) => (
                <tr key={row.id} className="hover:bg-blue-50 transition-colors border-b border-gray-200 odd:bg-white even:bg-slate-50">
                  {columns.map((col) => (
                    <td key={`${row.id}-${String(col.field)}`} className={`p-2 border-r border-gray-200 ${col.isNumeric ? 'text-right font-mono' : ''} ${isDense ? 'py-1' : 'py-2'}`}>
                       {col.format ? col.format(row[col.field]) : row[col.field]}
                    </td>
                  ))}
                </tr>
              ))
            )}
            
            {/* Empty State */}
            {sortedData.length === 0 && (
               <tr>
                 <td colSpan={columns.length + (groupBy ? 1 : 0)} className="p-10 text-center text-gray-400">
                    No records found matching your criteria.
                 </td>
               </tr>
            )}
          </tbody>

          {/* 5. Footer (Grand Totals) */}
          <tfoot className="bg-slate-100 sticky bottom-0 z-20 shadow-[0_-2px_10px_rgba(0,0,0,0.1)] border-t-2 border-slate-300 font-bold text-slate-800 text-xs uppercase">
             <tr>
                {groupBy && <td className="border-r border-gray-300 bg-slate-200"></td>}
                {columns.map((col, index) => {
                  if (col.sum) {
                    return (
                        <td key={`t-${String(col.field)}`} className="p-2 text-right border-r border-slate-300 font-mono text-sm bg-yellow-50 text-slate-900">
                            {col.format ? col.format(grandTotals[col.field as string]) : grandTotals[col.field as string]}
                        </td>
                    );
                  }
                  if (index === 0) return <td key="t-label" className="p-2 text-right border-r border-slate-300">Grand Total:</td>;
                  return <td key={`t-${String(col.field)}`} className="border-r border-slate-300"></td>
                })}
             </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};