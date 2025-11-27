import React, { useState, useMemo, useEffect, useRef } from 'react';
import { JournalEntry, JournalLine, AccountType } from '../types';
import { Plus, Trash2, Save, X, Search, Edit2, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';

interface JournalEntryManagerProps {
  entries: JournalEntry[];
  availableAccounts: { name: string; type: AccountType }[];
  onSave: (entry: JournalEntry) => void;
  onDelete: (id: string) => void;
}

const emptyLine = (): JournalLine => ({
  id: Math.random().toString(36).substr(2, 9),
  accountId: '',
  accountType: AccountType.EXPENSE,
  description: '',
  debit: 0,
  credit: 0
});

export const JournalEntryManager: React.FC<JournalEntryManagerProps> = ({ entries, availableAccounts, onSave, onDelete }) => {
  const [viewMode, setViewMode] = useState<'LIST' | 'EDIT'>('LIST');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Editor State
  const [currentEntry, setCurrentEntry] = useState<JournalEntry | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // --- NAVIGATION HELPERS ---
  const focusCell = (rowIndex: number, colIndex: number) => {
    // Small timeout to allow render to complete if a new row was added
    setTimeout(() => {
        const el = document.querySelector<HTMLElement>(`[data-row="${rowIndex}"][data-col="${colIndex}"]`);
        if (el) {
            el.focus();
            if (el instanceof HTMLInputElement) {
                el.select();
            }
        }
    }, 10);
  };

  const handleGridKeyDown = (e: React.KeyboardEvent, rowIndex: number, colIndex: number) => {
    if (!currentEntry) return;

    if (e.key === 'Enter') {
        e.preventDefault();
        const totalCols = 4; // Account, Desc, Debit, Credit
        
        if (colIndex < totalCols - 1) {
            // Move right
            focusCell(rowIndex, colIndex + 1);
        } else {
            // End of row
            if (rowIndex === currentEntry.lines.length - 1) {
                // Last row -> Add new line then move
                addLine();
                focusCell(rowIndex + 1, 0);
            } else {
                // Move to next row start
                focusCell(rowIndex + 1, 0);
            }
        }
    } else if (e.key === 'ArrowUp') {
        if (rowIndex > 0) {
            e.preventDefault();
            focusCell(rowIndex - 1, colIndex);
        }
    } else if (e.key === 'ArrowDown') {
        if (rowIndex < currentEntry.lines.length - 1) {
             e.preventDefault();
             focusCell(rowIndex + 1, colIndex);
        }
    }
  };

  // --- LIST VIEW LOGIC ---
  const filteredEntries = useMemo(() => {
    if (!searchTerm) return entries;
    const lower = searchTerm.toLowerCase();
    return entries.filter(e => 
      e.reference.toLowerCase().includes(lower) || 
      e.description.toLowerCase().includes(lower) ||
      e.date.includes(lower)
    );
  }, [entries, searchTerm]);

  const handleEdit = (entry: JournalEntry) => {
    setCurrentEntry(JSON.parse(JSON.stringify(entry)));
    setValidationError(null);
    setViewMode('EDIT');
  };

  const handleCreateNew = () => {
    setCurrentEntry({
      id: '', 
      date: new Date().toISOString().split('T')[0],
      reference: `JE-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`,
      description: '',
      lines: [emptyLine(), emptyLine()],
      totalAmount: 0
    });
    setValidationError(null);
    setViewMode('EDIT');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this Journal Entry? This action cannot be undone.')) {
      onDelete(id);
    }
  };

  // --- EDITOR LOGIC ---
  const updateHeader = (field: keyof JournalEntry, value: any) => {
    if (!currentEntry) return;
    setCurrentEntry({ ...currentEntry, [field]: value });
  };

  const updateLine = (lineId: string, field: keyof JournalLine, value: any) => {
    if (!currentEntry) return;
    const newLines = currentEntry.lines.map(line => {
      if (line.id === lineId) {
        const updated = { ...line, [field]: value };
        if (field === 'accountId') {
           const acct = availableAccounts.find(a => a.name === value);
           if (acct) updated.accountType = acct.type;
        }
        if (field === 'debit' && Number(value) !== 0) updated.credit = 0;
        if (field === 'credit' && Number(value) !== 0) updated.debit = 0;
        return updated;
      }
      return line;
    });
    setCurrentEntry({ ...currentEntry, lines: newLines });
  };

  const addLine = () => {
    if (!currentEntry) return;
    setCurrentEntry(prev => {
        if (!prev) return prev;
        return { ...prev, lines: [...prev.lines, emptyLine()] };
    });
  };

  const removeLine = (lineId: string) => {
    if (!currentEntry) return;
    setCurrentEntry({ ...currentEntry, lines: currentEntry.lines.filter(l => l.id !== lineId) });
  };

  const totals = useMemo(() => {
    if (!currentEntry) return { debit: 0, credit: 0, diff: 0 };
    const debit = currentEntry.lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
    const credit = currentEntry.lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);
    return { debit, credit, diff: debit - credit };
  }, [currentEntry]);

  const handleSave = () => {
    if (!currentEntry) return;
    
    if (!currentEntry.date) { setValidationError('Date is required.'); return; }
    if (!currentEntry.reference) { setValidationError('Reference is required.'); return; }
    if (Math.abs(totals.diff) > 0.01) { setValidationError(`Entry is not balanced. Difference: ${totals.diff.toFixed(2)}`); return; }
    if (currentEntry.lines.length < 2) { setValidationError('A journal entry must have at least two lines.'); return; }
    if (currentEntry.lines.some(l => !l.accountId)) { setValidationError('All lines must have an account selected.'); return; }

    const entryToSave = {
        ...currentEntry,
        totalAmount: totals.debit,
        id: currentEntry.id || `JE-${Date.now()}`
    };

    onSave(entryToSave);
    setViewMode('LIST');
  };

  // --- RENDER ---
  
  if (viewMode === 'LIST') {
    return (
      <div className="flex flex-col h-full bg-white shadow-md rounded-lg overflow-hidden font-sans border border-slate-200">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-indigo-600" />
                Journal Entries
            </h2>
            <div className="flex gap-2">
                <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                        type="text" 
                        placeholder="Search Ref, Desc, Date..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none w-64"
                    />
                </div>
                <button 
                    onClick={handleCreateNew}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                    <Plus className="w-4 h-4" /> New Entry
                </button>
            </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-50 p-4">
            {filteredEntries.length === 0 ? (
                <div className="text-center text-slate-400 mt-20">No entries found.</div>
            ) : (
                <div className="space-y-3">
                    {filteredEntries.map(entry => (
                        <div key={entry.id} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex items-center justify-between group">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-1">
                                    <span className="font-bold text-slate-800">{entry.reference}</span>
                                    <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{entry.date}</span>
                                </div>
                                <div className="text-sm text-slate-600">{entry.description || 'No description provided.'}</div>
                                <div className="text-xs text-slate-400 mt-1">{entry.lines.length} lines</div>
                            </div>
                            <div className="text-right px-6 border-l border-slate-100">
                                <div className="text-sm text-slate-500 uppercase text-[10px] font-bold">Total Amount</div>
                                <div className="font-mono font-bold text-slate-800">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(entry.totalAmount)}</div>
                            </div>
                            <div className="flex gap-2 pl-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => handleEdit(entry)} className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors" title="Edit">
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDelete(entry.id)} className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors" title="Delete">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>
    );
  }

  // --- EDIT MODE ---
  return (
    <div className="flex flex-col h-full bg-white shadow-xl rounded-lg overflow-hidden font-sans">
       {/* Header Toolbar */}
       <div className="bg-slate-800 text-white px-4 py-3 flex justify-between items-center shadow-lg z-10">
           <div className="flex items-center gap-4">
               <button onClick={() => setViewMode('LIST')} className="hover:bg-slate-700 p-2 rounded-full transition-colors">
                   <ArrowLeft className="w-5 h-5" />
               </button>
               <div>
                   <h2 className="text-lg font-bold flex items-center gap-2">
                       {currentEntry?.id ? 'Edit Journal Entry' : 'New Journal Entry'}
                       <span className="text-xs font-normal text-slate-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-700">Master-Detail</span>
                   </h2>
               </div>
           </div>
           <div className="flex gap-3">
               <button 
                  onClick={() => setViewMode('LIST')}
                  className="px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
               >
                   Cancel
               </button>
               <button 
                  onClick={handleSave}
                  className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-bold shadow-md transition-transform active:scale-95 ${
                      Math.abs(totals.diff) < 0.01 
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white' 
                      : 'bg-slate-600 text-slate-400 cursor-not-allowed'
                  }`}
               >
                   <Save className="w-4 h-4" /> Save Entry
               </button>
           </div>
       </div>

       <div className="flex-1 overflow-auto bg-slate-50 p-6">
           <div className="max-w-[1400px] mx-auto space-y-4">
               
               {validationError && (
                   <div className="bg-red-50 text-red-700 p-3 rounded border border-red-200 flex items-center gap-3 animate-in slide-in-from-top-2 text-sm shadow-sm">
                       <AlertCircle className="w-4 h-4" />
                       <span className="font-medium">{validationError}</span>
                   </div>
               )}

               {/* Master Data */}
               <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-wrap gap-4 items-end">
                    <div className="w-40">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Date</label>
                        <input 
                            type="date" 
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            value={currentEntry?.date}
                            onChange={(e) => updateHeader('date', e.target.value)}
                        />
                    </div>
                    <div className="w-48">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Reference #</label>
                        <input 
                            type="text" 
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            value={currentEntry?.reference}
                            onChange={(e) => updateHeader('reference', e.target.value)}
                        />
                    </div>
                    <div className="flex-1 min-w-[300px]">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Description / Memo</label>
                        <input 
                            type="text" 
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            value={currentEntry?.description}
                            onChange={(e) => updateHeader('description', e.target.value)}
                        />
                    </div>
               </div>

               {/* Detail Grid */}
               <div className="bg-white rounded-lg shadow-sm border border-slate-300 overflow-hidden">
                   <div className="bg-slate-100 p-2 border-b border-slate-300 flex justify-between items-center">
                       <h3 className="font-bold text-slate-700 text-xs uppercase tracking-wider ml-2">Transaction Lines</h3>
                       <button onClick={addLine} className="text-xs flex items-center gap-1 bg-white border border-slate-300 px-3 py-1 rounded hover:bg-slate-50 text-indigo-700 font-medium shadow-sm transition-colors">
                           <Plus className="w-3 h-3" /> Add Line
                       </button>
                   </div>
                   
                   <table className="w-full text-sm border-collapse">
                       <thead>
                           <tr className="text-left text-[11px] font-bold text-slate-600 uppercase bg-slate-50">
                               <th className="p-2 border-r border-b border-slate-300 w-10 text-center">#</th>
                               <th className="p-2 border-r border-b border-slate-300 w-1/4">Account (Select)</th>
                               <th className="p-2 border-r border-b border-slate-300">Description (Text)</th>
                               <th className="p-2 border-r border-b border-slate-300 w-32 text-right">Debit</th>
                               <th className="p-2 border-r border-b border-slate-300 w-32 text-right">Credit</th>
                               <th className="p-2 border-b border-slate-300 w-10 text-center"></th>
                           </tr>
                       </thead>
                       <tbody>
                           {currentEntry?.lines.map((line, index) => (
                               <tr key={line.id} className="hover:bg-slate-50 transition-colors">
                                   <td className="text-center text-slate-400 text-xs border-r border-b border-slate-200 bg-slate-50 select-none">
                                       {index + 1}
                                   </td>
                                   
                                   {/* Account */}
                                   <td className="border-r border-b border-slate-200 p-0 h-9 relative focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-500 focus-within:z-10">
                                       <select 
                                           data-row={index}
                                           data-col={0}
                                           className="w-full h-full px-2 border-none bg-transparent outline-none text-sm appearance-none cursor-pointer"
                                           value={line.accountId}
                                           onChange={(e) => updateLine(line.id, 'accountId', e.target.value)}
                                           onKeyDown={(e) => handleGridKeyDown(e, index, 0)}
                                       >
                                           <option value="">Select Account...</option>
                                           {availableAccounts.map(acct => (
                                               <option key={acct.name} value={acct.name}>{acct.name}</option>
                                           ))}
                                       </select>
                                   </td>
                                   
                                   {/* Description */}
                                   <td className="border-r border-b border-slate-200 p-0 h-9 relative focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-500 focus-within:z-10">
                                       <input 
                                           data-row={index}
                                           data-col={1}
                                           type="text" 
                                           className="w-full h-full px-2 border-none bg-transparent outline-none text-sm"
                                           value={line.description}
                                           onChange={(e) => updateLine(line.id, 'description', e.target.value)}
                                           onKeyDown={(e) => handleGridKeyDown(e, index, 1)}
                                           placeholder={currentEntry.description}
                                       />
                                   </td>
                                   
                                   {/* Debit */}
                                   <td className="border-r border-b border-slate-200 p-0 h-9 relative focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-500 focus-within:z-10 bg-white">
                                       <input 
                                           data-row={index}
                                           data-col={2}
                                           type="number" 
                                           step="0.01"
                                           className="w-full h-full px-2 border-none bg-transparent outline-none text-sm text-right font-mono"
                                           value={line.debit === 0 ? '' : line.debit}
                                           onChange={(e) => updateLine(line.id, 'debit', parseFloat(e.target.value) || 0)}
                                           onKeyDown={(e) => handleGridKeyDown(e, index, 2)}
                                           placeholder="0.00"
                                       />
                                   </td>
                                   
                                   {/* Credit */}
                                   <td className="border-r border-b border-slate-200 p-0 h-9 relative focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-500 focus-within:z-10 bg-white">
                                       <input 
                                           data-row={index}
                                           data-col={3}
                                           type="number" 
                                           step="0.01"
                                           className="w-full h-full px-2 border-none bg-transparent outline-none text-sm text-right font-mono"
                                           value={line.credit === 0 ? '' : line.credit}
                                           onChange={(e) => updateLine(line.id, 'credit', parseFloat(e.target.value) || 0)}
                                           onKeyDown={(e) => handleGridKeyDown(e, index, 3)}
                                           placeholder="0.00"
                                       />
                                   </td>
                                   
                                   {/* Action */}
                                   <td className="text-center border-b border-slate-200">
                                       <button onClick={() => removeLine(line.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1" tabIndex={-1}>
                                           <X className="w-4 h-4" />
                                       </button>
                                   </td>
                               </tr>
                           ))}
                       </tbody>
                       <tfoot className="bg-slate-50 border-t-2 border-slate-300">
                           <tr className="font-bold text-slate-700">
                               <td colSpan={3} className="p-2 text-right uppercase text-xs tracking-wider">Totals</td>
                               <td className="p-2 text-right font-mono text-sm border-r border-slate-200 bg-white">{totals.debit.toFixed(2)}</td>
                               <td className="p-2 text-right font-mono text-sm bg-white">{totals.credit.toFixed(2)}</td>
                               <td></td>
                           </tr>
                           {Math.abs(totals.diff) > 0.01 && (
                               <tr className="bg-red-50 text-red-700 font-bold border-t border-red-200">
                                   <td colSpan={3} className="p-2 text-right text-xs">Out of Balance</td>
                                   <td colSpan={2} className="p-2 text-center text-xs">
                                       Diff: {totals.diff.toFixed(2)}
                                   </td>
                                   <td></td>
                               </tr>
                           )}
                       </tfoot>
                   </table>
                   <div className="bg-yellow-50 px-4 py-2 text-[10px] text-yellow-800 border-t border-yellow-100 flex items-center gap-2">
                       <span className="font-bold border border-yellow-600 rounded px-1">ENTER</span> 
                       <span>to move next cell / add row</span>
                       <span className="ml-2 font-bold border border-yellow-600 rounded px-1">ARROWS</span> 
                       <span>to navigate up/down</span>
                   </div>
               </div>
           </div>
       </div>
    </div>
  );
};