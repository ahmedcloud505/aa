
import React, { useState, useEffect, useMemo } from 'react';
import { ReportGrid } from './components/ReportGrid';
import { Dashboard } from './components/Dashboard';
import { PivotTable } from './components/PivotTable';
import { JournalEntryManager } from './components/JournalEntryManager';
import { SettingsPanel } from './components/SettingsPanel'; // Import Settings
import { analyzeFinancialReport } from './services/geminiService';
import { Transaction, AccountType, ReportView, GridColumn, AccountSummary, JournalEntry, AppSettings } from './types';
import { LayoutDashboard, FileText, Table, BarChart3, Bot, Printer, Loader2, DollarSign, Scale, Grid3X3, BookOpen, Settings } from 'lucide-react';
import { X } from 'lucide-react';

// --- CONSTANTS ---
const ACCOUNTS_LIST = [
    { name: 'Cash', type: AccountType.ASSET },
    { name: 'Petty Cash', type: AccountType.ASSET },
    { name: 'Accounts Receivable', type: AccountType.ASSET },
    { name: 'Inventory', type: AccountType.ASSET },
    { name: 'Office Equipment', type: AccountType.ASSET },
    { name: 'Accounts Payable', type: AccountType.LIABILITY },
    { name: 'Credit Card', type: AccountType.LIABILITY },
    { name: 'Sales Tax Payable', type: AccountType.LIABILITY },
    { name: 'Owner Equity', type: AccountType.EQUITY },
    { name: 'Retained Earnings', type: AccountType.EQUITY },
    { name: 'Consulting Revenue', type: AccountType.REVENUE },
    { name: 'Product Sales', type: AccountType.REVENUE },
    { name: 'Office Supplies', type: AccountType.EXPENSE },
    { name: 'Software Subs', type: AccountType.EXPENSE },
    { name: 'Rent Expense', type: AccountType.EXPENSE },
    { name: 'Utilities', type: AccountType.EXPENSE },
    { name: 'Travel', type: AccountType.EXPENSE }
];

const CATEGORIES = ['Operations', 'Sales', 'Admin', 'Overhead', 'Marketing'];

// --- MOCK DATA GENERATION ---
const generateMockData = (): Transaction[] => {
  const data: Transaction[] = [];

  for (let i = 0; i < 500; i++) {
    const acct = ACCOUNTS_LIST[Math.floor(Math.random() * ACCOUNTS_LIST.length)];
    const date = new Date(2023, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);
    
    // Logic to make data somewhat realistic
    let debit = 0;
    let credit = 0;
    // Skew random amount
    const amount = Number((Math.random() * 2000 + 10).toFixed(2));

    if ([AccountType.REVENUE, AccountType.LIABILITY, AccountType.EQUITY].includes(acct.type)) {
        if (Math.random() > 0.1) credit = amount; else debit = amount * 0.1; // occasional refund/payment
    } else {
        if (Math.random() > 0.1) debit = amount; else credit = amount * 0.1;
    }

    data.push({
      id: `TRX-${1000 + i}`,
      date: date.toISOString().split('T')[0],
      description: `Transaction for ${acct.name}`,
      account: acct.name,
      accountType: acct.type,
      category: CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)],
      debit,
      credit,
      reference: `REF-${Math.floor(Math.random() * 9999)}`
    });
  }
  return data;
};

// --- DATA AGGREGATION HELPERS ---

const aggregateByAccount = (transactions: Transaction[], typeFilter?: AccountType[]): AccountSummary[] => {
  const map: Record<string, AccountSummary> = {};

  transactions.forEach(t => {
    if (typeFilter && !typeFilter.includes(t.accountType)) return;

    if (!map[t.account]) {
      map[t.account] = {
        id: `ACC-${t.account.replace(/\s+/g, '')}`,
        account: t.account,
        accountType: t.accountType,
        debit: 0,
        credit: 0,
        balance: 0
      };
    }
    map[t.account].debit += t.debit;
    map[t.account].credit += t.credit;
  });

  return Object.values(map).map(item => {
    // Standard accounting equation logic for "Balance"
    if ([AccountType.ASSET, AccountType.EXPENSE].includes(item.accountType)) {
      item.balance = item.debit - item.credit;
    } else {
      item.balance = item.credit - item.debit;
    }
    return item;
  });
};

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ReportView>(ReportView.DASHBOARD);
  
  // State for Flat Transactions (The "Ledger")
  const [rawData, setRawData] = useState<Transaction[]>([]);
  
  // State for Journal Entries (Master-Detail Structure)
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  
  // AI State
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(false);

  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    themeMode: 'light',
    themeContrast: 'shadow',
    primaryColor: 'indigo',
    sidebarCaption: true,
    navLayout: 'vertical',
    sidebarPosition: 'left'
  });

  // Initialize Data
  useEffect(() => {
    setRawData(generateMockData());
  }, []);

  // --- JOURNAL ENTRY HANDLERS ---
  
  const handleSaveJournalEntry = (entry: JournalEntry) => {
    // 1. Update Journal Entries State
    let updatedEntries;
    const exists = journalEntries.find(e => e.id === entry.id);
    if (exists) {
        updatedEntries = journalEntries.map(e => e.id === entry.id ? entry : e);
        // Remove old transactions associated with this entry before re-adding
        setRawData(prev => prev.filter(t => !t.id.startsWith(entry.id))); 
    } else {
        updatedEntries = [...journalEntries, entry];
    }
    setJournalEntries(updatedEntries);

    // 2. Flatten and Push to Ledger (Transaction[])
    const newTransactions: Transaction[] = entry.lines.map((line, idx) => ({
        id: `${entry.id}-L${idx}`, // Composite ID
        date: entry.date,
        reference: entry.reference,
        description: line.description || entry.description,
        account: line.accountId,
        accountType: line.accountType,
        category: 'Journal Entry', // Default category
        debit: line.debit,
        credit: line.credit
    }));

    setRawData(prev => [...prev, ...newTransactions]);
  };

  const handleDeleteJournalEntry = (id: string) => {
    setJournalEntries(prev => prev.filter(e => e.id !== id));
    // Remove from ledger
    setRawData(prev => prev.filter(t => !t.id.startsWith(id)));
  };

  // --- DATA SELECTOR ---

  const getReportData = (): any[] => {
    switch (activeView) {
      case ReportView.DASHBOARD:
        return rawData;
      case ReportView.GENERAL_LEDGER:
        return rawData;
      case ReportView.TRIAL_BALANCE:
        return aggregateByAccount(rawData);
      case ReportView.INCOME_STATEMENT:
        return aggregateByAccount(rawData, [AccountType.REVENUE, AccountType.EXPENSE]);
      case ReportView.BALANCE_SHEET:
        return aggregateByAccount(rawData, [AccountType.ASSET, AccountType.LIABILITY, AccountType.EQUITY]);
      case ReportView.PIVOT_ANALYSIS:
        return rawData; // Pivot handles its own aggregation
      case ReportView.JOURNAL_ENTRIES:
        return journalEntries;
      default:
        return [];
    }
  };

  const handleAiAnalyze = async () => {
    if (!process.env.API_KEY) {
      alert("Please configure the API_KEY in the environment to use AI features.");
      return;
    }

    setIsAnalyzing(true);
    setShowAiPanel(true);
    setAiAnalysis('');
    
    // Get the data specific to the current view
    const reportData = getReportData();
    // Send view-specific data to AI to ensure context-aware analysis
    const result = await analyzeFinancialReport(activeView, reportData, `Analyzing ${activeView}. Data contains ${reportData.length} rows.`);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  // --- SETTINGS HANDLER ---
  const updateSettings = (key: keyof AppSettings, value: any) => {
      setSettings(prev => ({ ...prev, [key]: value }));
  };

  // --- REPORT CONFIGURATIONS ---

  const getReportColumns = (): GridColumn[] => {
    const currencyFormatter = (v: any) => v !== 0 ? `$${Number(v).toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-';

    switch (activeView) {
      case ReportView.GENERAL_LEDGER:
        return [
          { field: 'date', header: 'Date', width: '100px' },
          { field: 'reference', header: 'Ref #', width: '100px' },
          { field: 'account', header: 'Account', width: '150px' },
          { field: 'category', header: 'Category', width: '120px' },
          { field: 'description', header: 'Description' },
          { field: 'debit', header: 'Debit', isNumeric: true, format: currencyFormatter, sum: true },
          { field: 'credit', header: 'Credit', isNumeric: true, format: currencyFormatter, sum: true },
        ];
      case ReportView.TRIAL_BALANCE:
        return [
          { field: 'account', header: 'Account Name' },
          { field: 'accountType', header: 'Account Type', width: '150px' },
          { field: 'debit', header: 'Total Debit', isNumeric: true, format: currencyFormatter, sum: true },
          { field: 'credit', header: 'Total Credit', isNumeric: true, format: currencyFormatter, sum: true },
        ];
      case ReportView.INCOME_STATEMENT:
        return [
          { field: 'account', header: 'Account' },
          { field: 'accountType', header: 'Type', width: '150px' },
          { field: 'balance', header: 'Net Amount', isNumeric: true, format: currencyFormatter, sum: true },
        ];
      case ReportView.BALANCE_SHEET:
        return [
          { field: 'account', header: 'Account' },
          { field: 'accountType', header: 'Type', width: '150px' },
          { field: 'balance', header: 'Ending Balance', isNumeric: true, format: currencyFormatter, sum: true },
        ];
      default:
        return [];
    }
  };

  const reportData = useMemo(() => getReportData(), [activeView, rawData, journalEntries]);
  const reportColumns = useMemo(() => getReportColumns(), [activeView]);

  const navItems = [
    { id: ReportView.DASHBOARD, icon: LayoutDashboard, label: 'Executive Dashboard' },
    { id: ReportView.JOURNAL_ENTRIES, icon: BookOpen, label: 'Journal Entries' },
    { id: ReportView.PIVOT_ANALYSIS, icon: Grid3X3, label: 'Pivot Analysis' },
    { id: ReportView.GENERAL_LEDGER, icon: Table, label: 'General Ledger' },
    { id: ReportView.TRIAL_BALANCE, icon: Scale, label: 'Trial Balance' },
    { id: ReportView.INCOME_STATEMENT, icon: DollarSign, label: 'Income Statement' },
    { id: ReportView.BALANCE_SHEET, icon: FileText, label: 'Balance Sheet' },
  ];

  // Helper for dynamic colors
  const primaryColor = settings.primaryColor;

  // Render Sidebar Component
  const SidebarComponent = () => (
    <aside 
      className={`bg-slate-900 text-slate-300 flex-col hidden md:flex no-print shadow-xl z-30 transition-all duration-300 ${
          settings.sidebarCaption ? 'w-64' : 'w-20'
      }`}
    >
      <div className={`h-16 flex items-center px-4 border-b border-slate-800 bg-slate-950 ${settings.sidebarCaption ? 'justify-start' : 'justify-center'}`}>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-lg transition-colors bg-${primaryColor}-500 mr-3 shrink-0`}>A</div>
          {settings.sidebarCaption && <span className="font-bold text-lg tracking-tight text-white animate-in fade-in duration-200">AccuReport AI</span>}
      </div>
      
      <div className="p-4">
         {settings.sidebarCaption && <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 animate-in fade-in">Reports Center</div>}
         <nav className="space-y-1">
          {navItems.map(item => (
              <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  title={item.label}
                  className={`flex items-center w-full rounded-lg transition-all duration-200 group relative ${
                  settings.sidebarCaption ? 'px-3 py-2.5 space-x-3' : 'justify-center py-3'
                  } ${
                  activeView === item.id 
                      ? `bg-${primaryColor}-600 text-white shadow-lg` 
                      : 'hover:bg-slate-800 hover:text-white'
                  }`}
              >
              <item.icon className={`w-5 h-5 shrink-0 ${activeView === item.id ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}`} />
              {settings.sidebarCaption && <span className="font-medium text-sm whitespace-nowrap">{item.label}</span>}
              </button>
          ))}
         </nav>
      </div>

      <div className="mt-auto p-4 border-t border-slate-800 bg-slate-900">
          {settings.sidebarCaption ? (
              <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 animate-in fade-in">
                  <p className="font-semibold text-white text-sm mb-1">Enterprise License</p>
                  <p className="text-xs text-slate-500">Free Forever Edition</p>
              </div>
          ) : (
              <div className="flex justify-center">
                  <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              </div>
          )}
      </div>
    </aside>
  );

  return (
    <div className={`flex h-screen overflow-hidden bg-slate-50 text-slate-900 font-sans ${settings.themeMode === 'dark' ? 'dark' : ''}`}>
      
      {/* 1. SIDEBAR (If Vertical & Left) */}
      {settings.navLayout === 'vertical' && settings.sidebarPosition === 'left' && <SidebarComponent />}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-slate-100 relative transition-all">
        
        {/* Header */}
        <header className="bg-white border-b border-slate-200 shadow-sm z-20 no-print">
            <div className="h-16 flex items-center justify-between px-6">
                <div className="flex items-center">
                    {/* If Horizontal Layout, show Logo here */}
                    {settings.navLayout === 'horizontal' && (
                       <div className="flex items-center mr-6 border-r border-slate-200 pr-6 h-10">
                           <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-lg bg-${primaryColor}-500 mr-3`}>A</div>
                           <span className="font-bold text-lg tracking-tight text-slate-800">AccuReport AI</span>
                       </div>
                    )}

                    <h2 className="text-xl font-bold text-slate-800 tracking-tight">{activeView}</h2>
                    <span className="mx-3 text-slate-300">|</span>
                    <span className="text-sm text-slate-500">Generated: {new Date().toLocaleDateString()}</span>
                </div>
                
                {/* Top Toolbar */}
                <div className="flex items-center space-x-4">
                    <button 
                        onClick={handleAiAnalyze}
                        className={`flex items-center space-x-2 px-4 py-2 text-white rounded-full shadow-md transition-all transform hover:scale-105 text-sm font-medium bg-gradient-to-r from-${primaryColor}-600 to-purple-600 hover:from-${primaryColor}-700 hover:to-purple-700`}
                    >
                        <Bot className="w-4 h-4" />
                        <span>AI Analyst Insight</span>
                    </button>
                    
                    {/* Settings Button */}
                    <button 
                        onClick={() => setShowSettings(true)}
                        className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors animate-in fade-in"
                        title="Settings"
                    >
                        <Settings className="w-5 h-5" />
                    </button>

                    <div className="h-9 w-9 rounded-full bg-slate-200 border-2 border-white shadow-sm flex items-center justify-center text-slate-600 font-bold text-sm">
                        JD
                    </div>
                </div>
            </div>

            {/* Horizontal Menu (If selected) */}
            {settings.navLayout === 'horizontal' && (
               <div className="flex items-center px-6 overflow-x-auto border-t border-slate-100 bg-slate-50">
                  {navItems.map(item => (
                     <button
                        key={item.id}
                        onClick={() => setActiveView(item.id)}
                        className={`flex items-center space-x-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap text-sm font-medium ${
                           activeView === item.id 
                           ? `border-${primaryColor}-600 text-${primaryColor}-700 bg-${primaryColor}-50/50`
                           : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                        }`}
                     >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                     </button>
                  ))}
               </div>
            )}
        </header>

        {/* Workspace */}
        <div className="flex-1 overflow-hidden relative p-4 md:p-6">
           <div className={`h-full w-full flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden transition-shadow ${settings.themeContrast === 'shadow' ? 'shadow-lg' : 'shadow-none'}`}>
              {activeView === ReportView.DASHBOARD ? (
                 <div className="h-full overflow-y-auto scrollbar-thin p-2">
                    <Dashboard data={rawData} />
                 </div>
              ) : activeView === ReportView.PIVOT_ANALYSIS ? (
                 <PivotTable data={rawData} title="Financial Pivot Analysis" />
              ) : activeView === ReportView.JOURNAL_ENTRIES ? (
                 <JournalEntryManager 
                    entries={journalEntries}
                    availableAccounts={ACCOUNTS_LIST}
                    onSave={handleSaveJournalEntry}
                    onDelete={handleDeleteJournalEntry}
                 />
              ) : (
                  <ReportGrid 
                    title={`${activeView} Report`} 
                    data={reportData} 
                    columns={reportColumns} 
                  />
              )}
           </div>

           {/* AI Panel Overlay */}
           {showAiPanel && (
             <div className="absolute top-6 right-6 bottom-6 w-96 bg-white shadow-2xl border border-slate-200 rounded-xl flex flex-col z-30 no-print animate-in slide-in-from-right-10 fade-in duration-300">
                <div className={`p-4 border-b border-slate-100 flex justify-between items-center rounded-t-xl bg-gradient-to-r from-${primaryColor}-50 to-purple-50`}>
                    <div className={`flex items-center space-x-2 font-bold text-${primaryColor}-800`}>
                        <Bot className="w-5 h-5" />
                        <span>AI Financial Insights</span>
                    </div>
                    <button onClick={() => setShowAiPanel(false)} className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full p-1 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto scrollbar-thin flex-1 text-sm leading-relaxed text-slate-700">
                    {isAnalyzing ? (
                        <div className="flex flex-col items-center justify-center h-full space-y-4">
                            <Loader2 className={`w-10 h-10 text-${primaryColor}-600 animate-spin`} />
                            <p className="text-slate-500 font-medium animate-pulse">Analyzing financial data...</p>
                        </div>
                    ) : (
                        <div className={`prose prose-sm prose-${primaryColor}`}>
                           {aiAnalysis.split('\n').map((line, i) => {
                               if (line.trim().startsWith('##')) return <h3 key={i} className="text-md font-bold text-slate-900 mt-4 mb-2">{line.replace(/#/g, '')}</h3>;
                               if (line.trim().startsWith('#')) return <h2 key={i} className={`text-lg font-bold text-${primaryColor}-700 mb-3`}>{line.replace(/#/g, '')}</h2>;
                               if (line.trim().startsWith('*') || line.trim().startsWith('-')) return <li key={i} className={`ml-4 list-disc marker:text-${primaryColor}-400`}>{line.replace(/[*|-]/, '')}</li>;
                               return <p key={i} className="mb-2 text-slate-600">{line}</p>;
                           })}
                        </div>
                    )}
                </div>
                <div className="p-3 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 text-center uppercase tracking-wide">
                    Powered by Google Gemini 2.5
                </div>
             </div>
           )}
        </div>

        {/* Settings Drawer */}
        <SettingsPanel 
            isOpen={showSettings} 
            onClose={() => setShowSettings(false)}
            settings={settings}
            onUpdate={updateSettings}
        />
      </main>

      {/* 2. SIDEBAR (If Vertical & Right) */}
      {settings.navLayout === 'vertical' && settings.sidebarPosition === 'right' && <SidebarComponent />}
    </div>
  );
};

export default App;
