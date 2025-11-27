
export enum AccountType {
  ASSET = 'Asset',
  LIABILITY = 'Liability',
  EQUITY = 'Equity',
  REVENUE = 'Revenue',
  EXPENSE = 'Expense'
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  account: string;
  accountType: AccountType;
  category: string;
  debit: number;
  credit: number;
  reference: string;
}

export interface AccountSummary {
  id: string; // Added for grid key
  account: string;
  accountType: AccountType;
  debit: number;
  credit: number;
  balance: number;
}

// --- Master-Detail Interfaces ---
export interface JournalLine {
  id: string;
  accountId: string; // Using account name as ID for simplicity in this mock
  accountType: AccountType;
  description: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  reference: string;
  description: string;
  lines: JournalLine[];
  totalAmount: number; // Computed for list view
}

export enum ReportView {
  DASHBOARD = 'Dashboard',
  JOURNAL_ENTRIES = 'Journal Entries', // New View
  GENERAL_LEDGER = 'General Ledger',
  TRIAL_BALANCE = 'Trial Balance',
  INCOME_STATEMENT = 'Income Statement',
  BALANCE_SHEET = 'Balance Sheet',
  PIVOT_ANALYSIS = 'Pivot Analysis'
}

export interface GridColumn<T = any> {
  field: keyof T;
  header: string;
  width?: string;
  isNumeric?: boolean;
  format?: (val: any) => string;
  sum?: boolean;
}

// --- Settings Interfaces ---
export type ThemeColor = 'blue' | 'indigo' | 'violet' | 'emerald' | 'orange' | 'cyan' | 'rose' | 'amber';

export interface AppSettings {
  themeMode: 'light' | 'dark' | 'auto';
  themeContrast: 'contrast' | 'shadow';
  primaryColor: ThemeColor;
  sidebarCaption: boolean;
  navLayout: 'vertical' | 'horizontal'; // New: Sidebar vs Top Menu
  sidebarPosition: 'left' | 'right';     // New: Left vs Right Sidebar
}
