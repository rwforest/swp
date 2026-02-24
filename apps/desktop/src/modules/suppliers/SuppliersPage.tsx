import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
    Truck, Plus, Search, Edit, Trash2, X, ChevronLeft, ChevronRight,
    Phone, Mail,
} from 'lucide-react';
import type { Supplier, PaginatedResponse } from '@swp/types';

export function SuppliersPage(): React.ReactElement {
    const [suppliers, setSuppliers] = useState<PaginatedResponse<Supplier> | null>(null);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState({ name: '', phone: '', email: '', gstin: '', address: '' });

    const load = useCallback(async () => {
        const result = await window.api.suppliers.list({ page, limit: 20, search }) as PaginatedResponse<Supplier>;
        setSuppliers(result);
    }, [page, search]);

    useEffect(() => { load(); }, [load]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (editingId) {
            await window.api.suppliers.update({ ...form, id: editingId });
        } else {
            await window.api.suppliers.create(form);
        }
        setShowForm(false); setEditingId(null);
        setForm({ name: '', phone: '', email: '', gstin: '', address: '' });
        await load();
    };

    const handleEdit = (s: Supplier) => {
        setForm({ name: s.name, phone: s.phone, email: s.email, gstin: s.gstin, address: s.address });
        setEditingId(s.id); setShowForm(true);
    };

    const handleDelete = async (id: number) => {
        await window.api.suppliers.delete(id);
        await load();
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Suppliers</h1>
                    <p className="text-muted-foreground">Manage supplier contacts and details</p>
                </div>
                <Button onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: '', phone: '', email: '', gstin: '', address: '' }); }}>
                    <Plus className="h-4 w-4 mr-1" /> Add Supplier
                </Button>
            </div>

            {showForm && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <CardTitle className="text-lg">{editingId ? 'Edit Supplier' : 'New Supplier'}</CardTitle>
                        <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}><X className="h-4 w-4" /></Button>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Supplier name" /></div>
                            <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                            <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                            <div className="space-y-2"><Label>GSTIN</Label><Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
                            <div className="md:col-span-2 space-y-2"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                            <div className="md:col-span-3 flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                                <Button type="submit">{editingId ? 'Update' : 'Create'}</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-9" placeholder="Search suppliers..." value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
                <p className="text-sm text-muted-foreground">{suppliers?.total ?? 0} suppliers</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {suppliers?.items.map((s) => (
                    <Card key={s.id} className="group hover:shadow-md transition-all">
                        <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/10">
                                        <Truck className="h-5 w-5 text-blue-500" />
                                    </div>
                                    <div>
                                        <p className="font-semibold">{s.name}</p>
                                        {s.gstin && <p className="text-xs text-muted-foreground">GSTIN: {s.gstin}</p>}
                                    </div>
                                </div>
                                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(s)}><Edit className="h-3.5 w-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(s.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                                </div>
                            </div>
                            <div className="space-y-1 text-sm text-muted-foreground">
                                {s.phone && <div className="flex items-center gap-2"><Phone className="h-3 w-3" />{s.phone}</div>}
                                {s.email && <div className="flex items-center gap-2"><Mail className="h-3 w-3" />{s.email}</div>}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
            {(!suppliers || suppliers.items.length === 0) && (
                <Card><CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <Truck className="h-10 w-10 mb-2 opacity-50" /><p>No suppliers yet. Add your first supplier!</p>
                </CardContent></Card>
            )}

            {suppliers && suppliers.totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">Page {suppliers.page} of {suppliers.totalPages}</p>
                    <div className="flex gap-1">
                        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                        <Button variant="outline" size="sm" disabled={page >= suppliers.totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
                    </div>
                </div>
            )}
        </div>
    );
}
