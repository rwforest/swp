import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
    Users, Plus, Search, Edit, Trash2, X, ChevronLeft, ChevronRight,
    Phone, Mail, IndianRupee,
} from 'lucide-react';
import type { Customer, PaginatedResponse } from '@swp/types';

export function CustomersPage(): React.ReactElement {
    const [customers, setCustomers] = useState<PaginatedResponse<Customer> | null>(null);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState({ name: '', phone: '', email: '', gstin: '', address: '' });

    const loadCustomers = useCallback(async () => {
        const result = await window.api.customers.list({ page, limit: 20, search }) as PaginatedResponse<Customer>;
        setCustomers(result);
    }, [page, search]);

    useEffect(() => { loadCustomers(); }, [loadCustomers]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (editingId) {
            await window.api.customers.update({ ...form, id: editingId });
        } else {
            await window.api.customers.create(form);
        }
        setShowForm(false); setEditingId(null);
        setForm({ name: '', phone: '', email: '', gstin: '', address: '' });
        await loadCustomers();
    };

    const handleEdit = (c: Customer) => {
        setForm({ name: c.name, phone: c.phone, email: c.email, gstin: c.gstin, address: c.address });
        setEditingId(c.id); setShowForm(true);
    };

    const handleDelete = async (id: number) => {
        await window.api.customers.delete(id);
        await loadCustomers();
    };

    const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
                    <p className="text-muted-foreground">Manage customer contacts and outstanding payments</p>
                </div>
                <Button onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: '', phone: '', email: '', gstin: '', address: '' }); }}>
                    <Plus className="h-4 w-4 mr-1" /> Add Customer
                </Button>
            </div>

            {/* Form */}
            {showForm && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <CardTitle className="text-lg">{editingId ? 'Edit Customer' : 'New Customer'}</CardTitle>
                        <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}><X className="h-4 w-4" /></Button>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Customer name" /></div>
                            <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" /></div>
                            <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" /></div>
                            <div className="space-y-2"><Label>GSTIN</Label><Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} placeholder="GST Number" /></div>
                            <div className="md:col-span-2 space-y-2"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" /></div>
                            <div className="md:col-span-3 flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                                <Button type="submit">{editingId ? 'Update' : 'Create'}</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {/* Search */}
            <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-9" placeholder="Search customers..." value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
                <p className="text-sm text-muted-foreground">{customers?.total ?? 0} customers</p>
            </div>

            {/* Customer Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {customers?.items.map((c) => (
                    <Card key={c.id} className="group hover:shadow-md transition-all">
                        <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                                        <Users className="h-5 w-5 text-primary" />
                                    </div>
                                    <div>
                                        <p className="font-semibold">{c.name}</p>
                                        {c.gstin && <p className="text-xs text-muted-foreground">GSTIN: {c.gstin}</p>}
                                    </div>
                                </div>
                                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(c)}><Edit className="h-3.5 w-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                </div>
                            </div>
                            <div className="space-y-1 text-sm text-muted-foreground">
                                {c.phone && <div className="flex items-center gap-2"><Phone className="h-3 w-3" />{c.phone}</div>}
                                {c.email && <div className="flex items-center gap-2"><Mail className="h-3 w-3" />{c.email}</div>}
                            </div>
                            {c.outstandingAmount > 0 && (
                                <div className="mt-3 flex items-center gap-1 rounded-lg bg-orange-500/10 p-2 text-sm text-orange-500">
                                    <IndianRupee className="h-3.5 w-3.5" />
                                    <span className="font-medium">{formatCurrency(c.outstandingAmount)}</span>
                                    <span className="text-xs">outstanding</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
            {(!customers || customers.items.length === 0) && (
                <Card><CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <Users className="h-10 w-10 mb-2 opacity-50" />
                    <p>No customers yet. Add your first customer!</p>
                </CardContent></Card>
            )}

            {/* Pagination */}
            {customers && customers.totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">Page {customers.page} of {customers.totalPages}</p>
                    <div className="flex gap-1">
                        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                        <Button variant="outline" size="sm" disabled={page >= customers.totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
                    </div>
                </div>
            )}
        </div>
    );
}
