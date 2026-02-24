import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
    Calculator, Plus, Trash2, X, IndianRupee,
    TrendingUp, TrendingDown, BookOpen, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import type { Expense, LedgerEntry, DateRangeFilter, ExpenseCategory } from '@swp/types';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
    'rent', 'salary', 'utilities', 'transport', 'office_supplies',
    'marketing', 'maintenance', 'insurance', 'taxes', 'other',
];

export function AccountingPage(): React.ReactElement {
    const [tab, setTab] = useState<'expenses' | 'ledger' | 'pnl'>('expenses');
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [ledger, setLedger] = useState<LedgerEntry[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ amount: 0, category: 'other' as ExpenseCategory, description: '', date: new Date().toISOString().split('T')[0]! });
    const [filter, setFilter] = useState<DateRangeFilter>({
        startDate: `${new Date().getFullYear()}-01-01`,
        endDate: new Date().toISOString().split('T')[0]!,
    });
    const [salesTotal, setSalesTotal] = useState(0);
    const [purchasesTotal, setPurchasesTotal] = useState(0);
    const [expensesTotal, setExpensesTotal] = useState(0);

    const loadData = useCallback(async () => {
        const [exp, sales, purchases, expTotal, ledgerData] = await Promise.all([
            window.api.expenses.list(filter),
            window.api.invoices.getSalesTotal(filter),
            window.api.invoices.getPurchasesTotal(filter),
            window.api.expenses.getTotal(filter),
            window.api.ledger.getAll(filter),
        ]);
        setExpenses(exp as Expense[]);
        setSalesTotal(sales as number);
        setPurchasesTotal(purchases as number);
        setExpensesTotal(expTotal as number);
        setLedger(ledgerData as LedgerEntry[]);
    }, [filter]);

    useEffect(() => { loadData(); }, [loadData]);

    const handleCreateExpense = async (e: React.FormEvent) => {
        e.preventDefault();
        await window.api.expenses.create(form);
        setShowForm(false);
        setForm({ amount: 0, category: 'other', description: '', date: new Date().toISOString().split('T')[0]! });
        await loadData();
    };

    const handleDeleteExpense = async (id: number) => {
        await window.api.expenses.delete(id);
        await loadData();
    };

    const grossProfit = salesTotal - purchasesTotal;
    const netProfit = grossProfit - expensesTotal;
    const formatCurrency = (v: number) => `$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    const catLabel = (c: string) => c.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Accounting</h1>
                    <p className="text-muted-foreground">Track expenses, income, and financial statements</p>
                </div>
                <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-1" /> Add Expense</Button>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardContent className="p-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10">
                            <TrendingUp className="h-5 w-5 text-emerald-500" />
                        </div>
                        <div><p className="text-xs text-muted-foreground">Total Sales</p><p className="text-lg font-bold">{formatCurrency(salesTotal)}</p></div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                            <TrendingDown className="h-5 w-5 text-blue-500" />
                        </div>
                        <div><p className="text-xs text-muted-foreground">Total Purchases</p><p className="text-lg font-bold">{formatCurrency(purchasesTotal)}</p></div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
                            <IndianRupee className="h-5 w-5 text-orange-500" />
                        </div>
                        <div><p className="text-xs text-muted-foreground">Total Expenses</p><p className="text-lg font-bold">{formatCurrency(expensesTotal)}</p></div>
                    </CardContent>
                </Card>
                <Card className={cn(netProfit >= 0 ? 'border-emerald-500/30' : 'border-red-500/30')}>
                    <CardContent className="p-4 flex items-center gap-3">
                        <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', netProfit >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10')}>
                            {netProfit >= 0 ? <ArrowUpRight className="h-5 w-5 text-emerald-500" /> : <ArrowDownRight className="h-5 w-5 text-red-500" />}
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">Net Profit</p>
                            <p className={cn('text-lg font-bold', netProfit >= 0 ? 'text-emerald-500' : 'text-red-500')}>
                                {netProfit < 0 ? '-' : ''}{formatCurrency(netProfit)}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Date Filter */}
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                    <Label className="text-sm">From</Label>
                    <Input type="date" className="w-40" value={filter.startDate} onChange={(e) => setFilter({ ...filter, startDate: e.target.value })} />
                </div>
                <div className="flex items-center gap-2">
                    <Label className="text-sm">To</Label>
                    <Input type="date" className="w-40" value={filter.endDate} onChange={(e) => setFilter({ ...filter, endDate: e.target.value })} />
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit">
                {(['expenses', 'ledger', 'pnl'] as const).map((t) => (
                    <button key={t} onClick={() => setTab(t)}
                        className={cn('px-4 py-1.5 rounded-md text-sm font-medium transition-colors',
                            tab === t ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                        {t === 'pnl' ? 'P&L Statement' : t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                ))}
            </div>

            {/* Expense Form */}
            {showForm && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <CardTitle className="text-lg">New Expense</CardTitle>
                        <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}><X className="h-4 w-4" /></Button>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateExpense} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <Label>Amount $ *</Label>
                                <Input type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}>
                                    {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label>Date</Label>
                                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Description</Label>
                                <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Note" />
                            </div>
                            <div className="md:col-span-4 flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                                <Button type="submit">Add Expense</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {/* Expenses Tab */}
            {tab === 'expenses' && (
                <Card>
                    <CardContent className="p-0">
                        <table className="w-full text-sm">
                            <thead><tr className="border-b bg-muted/50">
                                <th className="text-left p-3 font-medium">Date</th>
                                <th className="text-left p-3 font-medium">Category</th>
                                <th className="text-left p-3 font-medium">Description</th>
                                <th className="text-right p-3 font-medium">Amount</th>
                                <th className="text-right p-3 font-medium">Actions</th>
                            </tr></thead>
                            <tbody>
                                {expenses.map((e) => (
                                    <tr key={e.id} className="border-b hover:bg-accent/30 transition-colors">
                                        <td className="p-3 text-muted-foreground">{e.date}</td>
                                        <td className="p-3"><span className="rounded-full bg-muted px-2 py-0.5 text-xs">{catLabel(e.category)}</span></td>
                                        <td className="p-3">{e.description || '—'}</td>
                                        <td className="p-3 text-right font-medium">{formatCurrency(e.amount)}</td>
                                        <td className="p-3 text-right">
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteExpense(e.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                        </td>
                                    </tr>
                                ))}
                                {expenses.length === 0 && (
                                    <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">
                                        <Calculator className="h-10 w-10 mx-auto mb-2 opacity-50" /><p>No expenses recorded for this period</p>
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            )}

            {/* Ledger Tab */}
            {tab === 'ledger' && (
                <Card>
                    <CardContent className="p-0">
                        <table className="w-full text-sm">
                            <thead><tr className="border-b bg-muted/50">
                                <th className="text-left p-3 font-medium">Date</th>
                                <th className="text-left p-3 font-medium">Description</th>
                                <th className="text-right p-3 font-medium text-emerald-500">Debit</th>
                                <th className="text-right p-3 font-medium text-red-500">Credit</th>
                                <th className="text-right p-3 font-medium">Balance</th>
                            </tr></thead>
                            <tbody>
                                {ledger.map((entry, i) => (
                                    <tr key={i} className="border-b hover:bg-accent/30 transition-colors">
                                        <td className="p-3 text-muted-foreground">{entry.date}</td>
                                        <td className="p-3">{entry.narration}</td>
                                        <td className="p-3 text-right text-emerald-500">{entry.debit > 0 ? formatCurrency(entry.debit) : ''}</td>
                                        <td className="p-3 text-right text-red-500">{entry.credit > 0 ? formatCurrency(entry.credit) : ''}</td>
                                        <td className="p-3 text-right font-medium">{formatCurrency(entry.debit - entry.credit)}</td>
                                    </tr>
                                ))}
                                {ledger.length === 0 && (
                                    <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">
                                        <BookOpen className="h-10 w-10 mx-auto mb-2 opacity-50" /><p>No ledger entries for this period</p>
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            )}

            {/* P&L Tab */}
            {tab === 'pnl' && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Profit & Loss Statement</CardTitle>
                        <CardDescription>{filter.startDate} to {filter.endDate}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <h3 className="font-semibold text-emerald-500">Revenue</h3>
                            <div className="flex justify-between pl-4 text-sm"><span>Sales Revenue</span><span className="font-medium">{formatCurrency(salesTotal)}</span></div>
                            <Separator />
                            <div className="flex justify-between font-semibold"><span>Total Revenue</span><span>{formatCurrency(salesTotal)}</span></div>
                        </div>
                        <div className="space-y-2">
                            <h3 className="font-semibold text-red-500">Cost of Goods Sold</h3>
                            <div className="flex justify-between pl-4 text-sm"><span>Purchases</span><span className="font-medium">{formatCurrency(purchasesTotal)}</span></div>
                            <Separator />
                            <div className="flex justify-between font-semibold"><span>Gross Profit</span>
                                <span className={grossProfit >= 0 ? 'text-emerald-500' : 'text-red-500'}>{grossProfit < 0 ? '-' : ''}{formatCurrency(grossProfit)}</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <h3 className="font-semibold text-orange-500">Operating Expenses</h3>
                            <div className="flex justify-between pl-4 text-sm"><span>Total Expenses</span><span className="font-medium">{formatCurrency(expensesTotal)}</span></div>
                        </div>
                        <Separator className="my-4" />
                        <div className="flex justify-between text-lg font-bold">
                            <span>Net Profit / (Loss)</span>
                            <span className={cn(netProfit >= 0 ? 'text-emerald-500' : 'text-red-500')}>
                                {netProfit < 0 ? '-' : ''}{formatCurrency(netProfit)}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
