import React, { useState, useMemo } from 'react';
import { Transaction } from '../types';
import { Download, Printer, Settings, RefreshCw } from 'lucide-react';

interface PivotTableProps {
  data: Transaction[];
  title: string;
}

type PivotField = 'account' | 'accountType' | 'category' | 'date_month' | 'date_year' | 'reference';
type ValueField = 'debit' | 'credit' | 'net_amount';

export const PivotTable: React.FC<PivotTableProps> = ({ data, title }) => {
  const [rowField, setRowField] = useState<PivotField>('account');
  const [colField, setColField] = useState<PivotField>('date_month');
  const [valField, setValField] = useState<ValueField>('net_amount');
  const [showControls, setShowControls] = useState(true);

  // Helper to extract value from transaction based on field definition
  const getValue = (t: Transaction, field: PivotField): string => {
    switch (field) {
      case 'date_month':
        return t.date.substring(0, 7); // YYYY-MM
      case 'date_year':
        return t.date.substring(0, 4); // YYYY
      default:
        return String(t[field as keyof Transaction] || 'Uncategorized');
    }
  };

  const getMetric = (t: Transaction, field: ValueField): number => {
    switch (field) {
      case 'debit': return t.debit;
      case 'credit': return t.credit;
      case 'net_amount': return t.debit - t.credit; // Simplistic net
      default: return 0;
    }
  };

  // Matrix Generation
  const matrix = useMemo(() => {
    const rowKeys = new Set<string>();
    const colKeys = new Set<string>();
    const valueMap: Record<string, Record<string, number>> = {};
    const rowTotals: Record<string, number> = {};
    const colTotals: Record<string, number> = {};
    let grandTotal = 0;

    data.forEach(t => {
      const r = getValue(t, rowField);
      const c = getValue(t, colField);
      const v = getMetric(t, valField);

      rowKeys.add(r);
      colKeys.add(c);

      if (!valueMap[r]) valueMap[r] = {};
      if (!valueMap[r][c]) valueMap[r][c] = 0;

      valueMap[r][c] += v;
      
      // Totals
      rowTotals[r] = (rowTotals[r] || 0) + v;
      colTotals[c] = (colTotals[c] || 0) + v;
      grandTotal += v;
    });

    const sortedRowKeys = Array.from(rowKeys).sort();
    const sortedColKeys = Array.from(colKeys).sort();

    return {
      rowKeys: sortedRowKeys,
      colKeys: sortedColKeys,
      valueMap,
      rowTotals,
      colTotals,
      grandTotal
    };
  }, [data, rowField, colField, valField]);

  const formatCurrency = (val: number) => {
    if (val === 0) return '-';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val);
  };

  const handlePrint = () => window.print();

  return (
    <div className="flex flex-col h-full bg-white shadow-md border border-gray-300 rounded-lg overflow-hidden font-sans">
      
      {/* Controls */}
      <div className={`bg-gray-50 p-4 border-b border-gray-200 no-print transition-all ${showControls ? 'block' : 'hidden'}`}>
        <div className="flex flex-wrap gap-6 items-end">
           <div>
             <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Row Labels</label>
             <select value={rowField} onChange={(e) => setRowField(e.target.value as PivotField)} className="block w-40 p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500">
                <option value="account">Account Name</option>
                <option value="accountType">Account Type</option>
                <option value="category">Category</option>
                <option value="reference">Reference ID</option>
             </select>
           </div>
           
           <div>
             <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Column Labels</label>
             <select value={colField} onChange={(e) => setColField(e.target.value as PivotField)} className="block w-40 p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500">
                <option value="date_month">Month (YYYY-MM)</option>
                <option value="date_year">Year</option>
                <option value="category">Category</option>
                <option value="accountType">Account Type</option>
             </select>
           </div>

           <div>
             <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Values (Sum)</label>
             <select value={valField} onChange={(e) => setValField(e.target.value as ValueField)} className="block w-40 p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500">
                <option value="net_amount">Net Amount</option>
                <option value="debit">Debit Only</option>
                <option value="credit">Credit Only</option>
             </select>
           </div>

           <div className="flex-1"></div>
           
           <button onClick={() => setShowControls(false)} className="text-sm text-blue-600 underline">Hide Controls for Print</button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-2 border-b border-gray-200 flex justify-between items-center no-print">
         <div className="flex items-center space-x-2">
            {!showControls && (
                <button onClick={() => setShowControls(true)} className="p-1.5 hover:bg-gray-100 rounded text-gray-600" title="Show Settings">
                    <Settings className="w-4 h-4" />
                </button>
            )}
            <span className="text-sm font-semibold text-gray-700 ml-2">Pivot Grid Analysis</span>
         </div>
         <div className="flex items-center space-x-2">
             <button onClick={handlePrint} className="flex items-center space-x-1 px-3 py-1.5 text-sm font-medium bg-slate-800 border border-slate-900 rounded-md hover:bg-slate-700 text-white shadow-sm transition-all">
                <Printer className="w-4 h-4" /> <span>Print Report</span>
             </button>
         </div>
      </div>

       {/* Print Header */}
      <div className="hidden print-only p-8 mb-4">
          <div className="flex justify-between items-end border-b-2 border-slate-800 pb-4 mb-4">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
                <p className="text-slate-600 mt-1">Pivot Analysis: {rowField} vs {colField}</p>
            </div>
            <div className="text-right">
                <p className="text-sm font-semibold text-slate-500">Date:</p>
                <p className="text-lg text-slate-800">{new Date().toLocaleDateString()}</p>
            </div>
          </div>
      </div>

      {/* The Matrix */}
      <div className="flex-1 overflow-auto p-4 bg-white relative">
        <table className="min-w-full text-sm border-collapse report-table">
            <thead>
                <tr>
                    <th className="bg-slate-100 p-3 border border-slate-300 font-bold text-left text-slate-700 min-w-[200px]">
                        {rowField.toUpperCase()} \ {colField.toUpperCase()}
                    </th>
                    {matrix.colKeys.map(col => (
                        <th key={col} className="bg-slate-100 p-3 border border-slate-300 font-bold text-right text-slate-700 min-w-[100px]">
                            {col}
                        </th>
                    ))}
                    <th className="bg-slate-200 p-3 border border-slate-300 font-bold text-right text-slate-900 min-w-[120px]">
                        Grand Total
                    </th>
                </tr>
            </thead>
            <tbody>
                {matrix.rowKeys.map(row => (
                    <tr key={row} className="hover:bg-blue-50 transition-colors odd:bg-white even:bg-slate-50/30">
                        <td className="p-2 border border-slate-200 font-medium text-slate-700">{row}</td>
                        {matrix.colKeys.map(col => (
                             <td key={`${row}-${col}`} className="p-2 border border-slate-200 text-right text-slate-600 font-mono">
                                 {formatCurrency(matrix.valueMap[row][col] || 0)}
                             </td>
                        ))}
                        <td className="p-2 border border-slate-200 text-right font-bold text-slate-900 bg-slate-50 font-mono">
                            {formatCurrency(matrix.rowTotals[row])}
                        </td>
                    </tr>
                ))}
            </tbody>
            <tfoot>
                <tr className="bg-slate-200 font-bold border-t-2 border-slate-400">
                    <td className="p-3 border border-slate-300 text-slate-900">Total</td>
                    {matrix.colKeys.map(col => (
                        <td key={`total-${col}`} className="p-3 border border-slate-300 text-right text-slate-900 font-mono">
                            {formatCurrency(matrix.colTotals[col])}
                        </td>
                    ))}
                    <td className="p-3 border border-slate-300 text-right text-white bg-slate-800 font-mono">
                        {formatCurrency(matrix.grandTotal)}
                    </td>
                </tr>
            </tfoot>
        </table>
      </div>
    </div>
  );
};
