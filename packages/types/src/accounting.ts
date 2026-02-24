/** Expense category */
export type ExpenseCategory =
    | 'rent'
    | 'salary'
    | 'utilities'
    | 'transport'
    | 'office_supplies'
    | 'marketing'
    | 'maintenance'
    | 'insurance'
    | 'taxes'
    | 'other';

/** Expense record */
export interface Expense {
    id: number;
    category: ExpenseCategory;
    amount: number;
    date: string;
    description: string;
    paymentMode: string;
    createdAt: string;
}

/** Create expense input */
export interface CreateExpenseInput {
    category: ExpenseCategory;
    amount: number;
    date: string;
    description?: string;
    paymentMode?: string;
}

/** Ledger entry */
export interface LedgerEntry {
    id: number;
    account: string;
    debit: number;
    credit: number;
    date: string;
    referenceType: string;
    referenceId: number | null;
    narration: string;
    createdAt: string;
}

/** Dashboard summary */
export interface DashboardSummary {
    totalSalesToday: number;
    totalSalesWeek: number;
    totalSalesMonth: number;
    totalPurchasesMonth: number;
    totalExpensesMonth: number;
    revenue: number;
    profit: number;
    lowStockProducts: number;
    totalCustomers: number;
    totalProducts: number;
    recentInvoices: Invoice[];
    expenseBreakdown: Record<string, number>;
    monthlySales: Array<{ month: string; amount: number }>;
}

import type { Invoice } from './invoice';
