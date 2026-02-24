import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
    FileText, Plus, Search, Trash2, Eye, ChevronLeft, ChevronRight,
    X, IndianRupee, Calculator, ShoppingCart,
} from 'lucide-react';
import type { Invoice, Product, Customer, Supplier, PaginatedResponse, InvoiceType } from '@swp/types';

interface InvoiceItemForm {
    productId: number;
    productName: string;
    quantity: number;
    unitPrice: number;
    gstRate: number;
    discountPercent: number;
}

export function InvoicesPage(): React.ReactElement {
    const [invoices, setInvoices] = useState<PaginatedResponse<Invoice> | null>(null);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [showForm, setShowForm] = useState(false);
    const [products, setProducts] = useState<Product[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [invoiceType, setInvoiceType] = useState<InvoiceType>('sale');
    const [customerId, setCustomerId] = useState<number>(0);
    const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]!);
    const [notes, setNotes] = useState('');
    const [items, setItems] = useState<InvoiceItemForm[]>([]);
    const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);
    const [viewItems, setViewItems] = useState<Array<{ productName: string; quantity: number; unitPrice: number; gstRate: number; taxAmount: number; total: number }>>([]);

    const loadInvoices = useCallback(async () => {
        const params: Record<string, unknown> = { page, limit: 20, search };
        if (typeFilter) params['type'] = typeFilter;
        const result = await window.api.invoices.list(params) as PaginatedResponse<Invoice>;
        setInvoices(result);
    }, [page, search, typeFilter]);

    useEffect(() => { loadInvoices(); }, [loadInvoices]);

    const openForm = async () => {
        const [prods, custs] = await Promise.all([
            window.api.products.list({ page: 1, limit: 500 }),
            window.api.customers.list({ page: 1, limit: 500 }),
        ]);
        setProducts((prods as PaginatedResponse<Product>).items);
        setCustomers((custs as PaginatedResponse<Customer>).items);
        setItems([{ productId: 0, productName: '', quantity: 1, unitPrice: 0, gstRate: 18, discountPercent: 0 }]);
        setShowForm(true);
    };

    const addItem = () => {
        setItems([...items, { productId: 0, productName: '', quantity: 1, unitPrice: 0, gstRate: 18, discountPercent: 0 }]);
    };

    const removeItem = (index: number) => {
        setItems(items.filter((_, i) => i !== index));
    };

    const updateItem = (index: number, field: string, value: unknown) => {
        const newItems = [...items];
        const item = newItems[index]!;
        (item as Record<string, unknown>)[field] = value;

        if (field === 'productId') {
            const product = products.find((p) => p.id === Number(value));
            if (product) {
                item.productName = product.name;
                item.unitPrice = invoiceType === 'sale' ? product.sellingPrice : product.purchasePrice;
                item.gstRate = product.gstRate;
            }
        }
        setItems(newItems);
    };

    const calcItemTotal = (item: InvoiceItemForm) => {
        const sub = item.quantity * item.unitPrice;
        const disc = sub * (item.discountPercent / 100);
        const taxable = sub - disc;
        const tax = taxable * (item.gstRate / 100);
        return { subtotal: sub, discount: disc, tax, total: taxable + tax };
    };

    const grandTotal = items.reduce((sum, item) => sum + calcItemTotal(item).total, 0);
    const grandTax = items.reduce((sum, item) => sum + calcItemTotal(item).tax, 0);
    const grandSubtotal = items.reduce((sum, item) => sum + calcItemTotal(item).subtotal, 0);

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        const settings = await window.api.settings.getAll() as { invoicePrefix: string };
        await window.api.invoices.create({
            type: invoiceType,
            customerId: customerId || null,
            date: invoiceDate,
            notes,
            items: items.filter((i) => i.productId > 0).map((i) => ({
                productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice,
                gstRate: i.gstRate, discountPercent: i.discountPercent,
            })),
        }, settings.invoicePrefix);
        setShowForm(false);
        await loadInvoices();
    };

    const handleView = async (inv: Invoice) => {
        const invItems = await window.api.invoices.getItems(inv.id);
        setViewItems(invItems as typeof viewItems);
        setViewInvoice(inv);
    };

    const handleDelete = async (id: number) => {
        await window.api.invoices.delete(id);
        await loadInvoices();
    };

    const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    const statusColor = (s: string) =>
        s === 'paid' ? 'bg-emerald-500/10 text-emerald-500' :
            s === 'partial' ? 'bg-orange-500/10 text-orange-500' :
                s === 'draft' ? 'bg-muted text-muted-foreground' :
                    s === 'cancelled' ? 'bg-destructive/10 text-destructive' :
                        'bg-blue-500/10 text-blue-500';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Sales & Invoices</h1>
                    <p className="text-muted-foreground">Create and manage GST-compliant invoices</p>
                </div>
                <Button onClick={openForm}><Plus className="h-4 w-4 mr-1" /> New Invoice</Button>
            </div>

            {/* View Invoice Detail */}
            {viewInvoice && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-lg">{viewInvoice.invoiceNo}</CardTitle>
                            <CardDescription>{viewInvoice.date} · {viewInvoice.type.replace('_', ' ').toUpperCase()}</CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setViewInvoice(null)}><X className="h-4 w-4" /></Button>
                    </CardHeader>
                    <CardContent>
                        <table className="w-full text-sm mb-4">
                            <thead><tr className="border-b bg-muted/50">
                                <th className="text-left p-2">Item</th><th className="text-right p-2">Qty</th>
                                <th className="text-right p-2">Price</th><th className="text-right p-2">GST</th>
                                <th className="text-right p-2">Tax</th><th className="text-right p-2">Total</th>
                            </tr></thead>
                            <tbody>
                                {viewItems.map((item, i) => (
                                    <tr key={i} className="border-b">
                                        <td className="p-2">{item.productName}</td>
                                        <td className="p-2 text-right">{item.quantity}</td>
                                        <td className="p-2 text-right">{formatCurrency(item.unitPrice)}</td>
                                        <td className="p-2 text-right">{item.gstRate}%</td>
                                        <td className="p-2 text-right">{formatCurrency(item.taxAmount)}</td>
                                        <td className="p-2 text-right font-medium">{formatCurrency(item.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="flex justify-end">
                            <div className="w-64 space-y-1 text-sm">
                                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(viewInvoice.subtotal)}</span></div>
                                <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>{formatCurrency(viewInvoice.taxAmount)}</span></div>
                                {viewInvoice.discountAmount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-{formatCurrency(viewInvoice.discountAmount)}</span></div>}
                                <Separator />
                                <div className="flex justify-between font-bold text-base"><span>Total</span><span>{formatCurrency(viewInvoice.total)}</span></div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Create Invoice Form */}
            {showForm && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <CardTitle className="text-lg">Create Invoice</CardTitle>
                        <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}><X className="h-4 w-4" /></Button>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="space-y-2">
                                    <Label>Type</Label>
                                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                        value={invoiceType} onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}>
                                        <option value="sale">Sale Invoice</option>
                                        <option value="purchase">Purchase Invoice</option>
                                        <option value="credit_note">Credit Note</option>
                                        <option value="debit_note">Debit Note</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Customer</Label>
                                    <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                        value={customerId} onChange={(e) => setCustomerId(Number(e.target.value))}>
                                        <option value={0}>Walk-in Customer</option>
                                        {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Date</Label>
                                    <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Notes</Label>
                                    <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
                                </div>
                            </div>

                            {/* Items */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-base">Items</Label>
                                    <Button type="button" variant="outline" size="sm" onClick={addItem}>
                                        <Plus className="h-3 w-3 mr-1" /> Add Item
                                    </Button>
                                </div>
                                <div className="space-y-2">
                                    {items.map((item, idx) => (
                                        <div key={idx} className="grid grid-cols-12 gap-2 items-end rounded-lg border border-border/50 p-3">
                                            <div className="col-span-3 space-y-1">
                                                <Label className="text-xs">Product</Label>
                                                <select className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 text-xs"
                                                    value={item.productId} onChange={(e) => updateItem(idx, 'productId', Number(e.target.value))}>
                                                    <option value={0}>Select...</option>
                                                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                                </select>
                                            </div>
                                            <div className="col-span-2 space-y-1">
                                                <Label className="text-xs">Qty</Label>
                                                <Input className="h-8 text-xs" type="number" min="1" value={item.quantity}
                                                    onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))} />
                                            </div>
                                            <div className="col-span-2 space-y-1">
                                                <Label className="text-xs">Price $</Label>
                                                <Input className="h-8 text-xs" type="number" step="0.01" value={item.unitPrice}
                                                    onChange={(e) => updateItem(idx, 'unitPrice', Number(e.target.value))} />
                                            </div>
                                            <div className="col-span-1 space-y-1">
                                                <Label className="text-xs">GST%</Label>
                                                <Input className="h-8 text-xs" type="number" value={item.gstRate}
                                                    onChange={(e) => updateItem(idx, 'gstRate', Number(e.target.value))} />
                                            </div>
                                            <div className="col-span-1 space-y-1">
                                                <Label className="text-xs">Disc%</Label>
                                                <Input className="h-8 text-xs" type="number" value={item.discountPercent}
                                                    onChange={(e) => updateItem(idx, 'discountPercent', Number(e.target.value))} />
                                            </div>
                                            <div className="col-span-2 space-y-1 text-right">
                                                <Label className="text-xs">Total</Label>
                                                <p className="h-8 flex items-center justify-end text-sm font-semibold">{formatCurrency(calcItemTotal(item).total)}</p>
                                            </div>
                                            <div className="col-span-1 flex justify-end">
                                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive"
                                                    onClick={() => removeItem(idx)} disabled={items.length <= 1}>
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Totals */}
                            <div className="flex justify-end">
                                <div className="w-72 space-y-2 text-sm">
                                    <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(grandSubtotal)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Tax (GST)</span><span>{formatCurrency(grandTax)}</span></div>
                                    <Separator />
                                    <div className="flex justify-between font-bold text-lg"><span>Grand Total</span><span className="text-primary">{formatCurrency(grandTotal)}</span></div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                                <Button type="submit" disabled={items.every((i) => i.productId === 0)}>Create Invoice</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {/* Filter & Search */}
            <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-9" placeholder="Search invoices..." value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
                <select className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                    value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}>
                    <option value="">All Types</option>
                    <option value="sale">Sales</option>
                    <option value="purchase">Purchases</option>
                    <option value="credit_note">Credit Notes</option>
                    <option value="debit_note">Debit Notes</option>
                </select>
            </div>

            {/* Invoice Table */}
            <Card>
                <CardContent className="p-0">
                    <div className="overflow-auto">
                        <table className="w-full text-sm">
                            <thead><tr className="border-b bg-muted/50">
                                <th className="text-left p-3 font-medium">Invoice #</th>
                                <th className="text-left p-3 font-medium">Type</th>
                                <th className="text-left p-3 font-medium">Date</th>
                                <th className="text-right p-3 font-medium">Total</th>
                                <th className="text-right p-3 font-medium">Paid</th>
                                <th className="text-center p-3 font-medium">Status</th>
                                <th className="text-right p-3 font-medium">Actions</th>
                            </tr></thead>
                            <tbody>
                                {invoices?.items.map((inv) => (
                                    <tr key={inv.id} className="border-b hover:bg-accent/30 transition-colors">
                                        <td className="p-3 font-medium">{inv.invoiceNo}</td>
                                        <td className="p-3 text-muted-foreground capitalize">{inv.type.replace('_', ' ')}</td>
                                        <td className="p-3 text-muted-foreground">{inv.date}</td>
                                        <td className="p-3 text-right font-medium">{formatCurrency(inv.total)}</td>
                                        <td className="p-3 text-right">{formatCurrency(inv.amountPaid)}</td>
                                        <td className="p-3 text-center">
                                            <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-medium uppercase', statusColor(inv.status))}>
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td className="p-3 text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleView(inv)}><Eye className="h-3.5 w-3.5" /></Button>
                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(inv.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {(!invoices || invoices.items.length === 0) && (
                                    <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">
                                        <FileText className="h-10 w-10 mx-auto mb-2 opacity-50" />
                                        <p>No invoices yet. Create your first invoice!</p>
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {invoices && invoices.totalPages > 1 && (
                        <div className="flex items-center justify-between p-3 border-t">
                            <p className="text-xs text-muted-foreground">Page {invoices.page} of {invoices.totalPages}</p>
                            <div className="flex gap-1">
                                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                                <Button variant="outline" size="sm" disabled={page >= invoices.totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
