import { getDatabase } from '../connection';
import type { Expense, CreateExpenseInput, LedgerEntry, DateRangeFilter, AppSettings } from '@swp/types';

/** Repository for expense operations */
export const ExpenseRepository = {
    findAll(filter?: DateRangeFilter): Expense[] {
        if (filter) {
            return getDatabase().prepare(
                'SELECT * FROM expenses WHERE date BETWEEN ? AND ? ORDER BY date DESC'
            ).all(filter.startDate, filter.endDate) as Expense[];
        }
        return getDatabase().prepare('SELECT * FROM expenses ORDER BY date DESC').all() as Expense[];
    },

    create(input: CreateExpenseInput): Expense {
        const result = getDatabase().prepare(
            'INSERT INTO expenses (category, amount, date, description, payment_mode) VALUES (?, ?, ?, ?, ?)'
        ).run(input.category, input.amount, input.date, input.description ?? '', input.paymentMode ?? 'cash');
        return getDatabase().prepare('SELECT * FROM expenses WHERE id = ?').get(Number(result.lastInsertRowid)) as Expense;
    },

    getTotal(filter: DateRangeFilter): number {
        const result = getDatabase().prepare(
            'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date BETWEEN ? AND ?'
        ).get(filter.startDate, filter.endDate) as { total: number };
        return result.total;
    },

    getBreakdown(filter: DateRangeFilter): Record<string, number> {
        const rows = getDatabase().prepare(
            'SELECT category, SUM(amount) as total FROM expenses WHERE date BETWEEN ? AND ? GROUP BY category'
        ).all(filter.startDate, filter.endDate) as Array<{ category: string; total: number }>;
        const result: Record<string, number> = {};
        for (const row of rows) {
            result[row.category] = row.total;
        }
        return result;
    },

    delete(id: number): boolean {
        return getDatabase().prepare('DELETE FROM expenses WHERE id = ?').run(id).changes > 0;
    },
};

/** Repository for ledger entries */
export const LedgerRepository = {
    create(entry: Omit<LedgerEntry, 'id' | 'createdAt'>): LedgerEntry {
        const result = getDatabase().prepare(`
      INSERT INTO ledger_entries (account, debit, credit, date, reference_type, reference_id, narration)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(entry.account, entry.debit, entry.credit, entry.date,
            entry.referenceType, entry.referenceId, entry.narration);
        return getDatabase().prepare('SELECT * FROM ledger_entries WHERE id = ?').get(Number(result.lastInsertRowid)) as LedgerEntry;
    },

    findAll(filter?: DateRangeFilter): LedgerEntry[] {
        if (filter) {
            return getDatabase().prepare(
                'SELECT * FROM ledger_entries WHERE date BETWEEN ? AND ? ORDER BY date DESC, id DESC'
            ).all(filter.startDate, filter.endDate) as LedgerEntry[];
        }
        return getDatabase().prepare('SELECT * FROM ledger_entries ORDER BY date DESC, id DESC').all() as LedgerEntry[];
    },
};

/** Repository for app settings */
export const SettingsRepository = {
    get(key: string): string | null {
        const row = getDatabase().prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
        return row?.value ?? null;
    },

    set(key: string, value: string): void {
        getDatabase().prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
    },

    getAll(): AppSettings {
        const rows = getDatabase().prepare('SELECT * FROM settings').all() as Array<{ key: string; value: string }>;
        const map: Record<string, string> = {};
        for (const row of rows) {
            map[row.key] = row.value;
        }
        return {
            businessName: map['businessName'] ?? 'My Business',
            businessAddress: map['businessAddress'] ?? '',
            businessPhone: map['businessPhone'] ?? '',
            businessEmail: map['businessEmail'] ?? '',
            businessGstin: map['businessGstin'] ?? '',
            invoicePrefix: map['invoicePrefix'] ?? 'INV',
            currencySymbol: map['currencySymbol'] ?? '$',
            financialYearStart: map['financialYearStart'] ?? '04',
            theme: (map['theme'] as 'light' | 'dark') ?? 'light',
        };
    },

    updateAll(settings: Partial<AppSettings>): void {
        const db = getDatabase();
        const update = db.transaction(() => {
            for (const [key, value] of Object.entries(settings)) {
                if (value !== undefined) {
                    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, String(value));
                }
            }
        });
        update();
    },
};
