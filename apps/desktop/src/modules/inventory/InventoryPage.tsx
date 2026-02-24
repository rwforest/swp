import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
    Package, Plus, Search, Edit, Trash2, AlertTriangle,
    ChevronLeft, ChevronRight, X, PackagePlus,
} from 'lucide-react';
import type { Product, Category, Unit, PaginatedResponse } from '@swp/types';

interface ProductFormData {
    name: string;
    sku: string;
    hsnCode: string;
    categoryId: number;
    unitId: number;
    purchasePrice: number;
    sellingPrice: number;
    gstRate: number;
    stockQty: number;
    lowStockThreshold: number;
    batchNo: string;
    expiryDate: string;
    description: string;
}

const emptyForm: ProductFormData = {
    name: '', sku: '', hsnCode: '', categoryId: 0, unitId: 0,
    purchasePrice: 0, sellingPrice: 0, gstRate: 18, stockQty: 0,
    lowStockThreshold: 10, batchNo: '', expiryDate: '', description: '',
};

export function InventoryPage(): React.ReactElement {
    const [products, setProducts] = useState<PaginatedResponse<Product> | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [units, setUnits] = useState<Unit[]>([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState<ProductFormData>(emptyForm);
    const [showLowStock, setShowLowStock] = useState(false);
    const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

    const loadProducts = useCallback(async () => {
        const result = await window.api.products.list({ page, limit: 20, search }) as PaginatedResponse<Product>;
        setProducts(result);
    }, [page, search]);

    const loadMeta = useCallback(async () => {
        const [cats, uns, lowStock] = await Promise.all([
            window.api.categories.list(),
            window.api.units.list(),
            window.api.products.getLowStock(),
        ]);
        setCategories(cats as Category[]);
        setUnits(uns as Unit[]);
        setLowStockProducts(lowStock as Product[]);
    }, []);

    useEffect(() => { loadProducts(); }, [loadProducts]);
    useEffect(() => { loadMeta(); }, [loadMeta]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (editingId) {
            await window.api.products.update({ ...form, id: editingId });
        } else {
            await window.api.products.create(form);
        }
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
        await loadProducts();
        await loadMeta();
    };

    const handleEdit = (product: Product) => {
        setForm({
            name: product.name, sku: product.sku, hsnCode: product.hsnCode,
            categoryId: product.categoryId, unitId: product.unitId,
            purchasePrice: product.purchasePrice, sellingPrice: product.sellingPrice,
            gstRate: product.gstRate, stockQty: product.stockQty,
            lowStockThreshold: product.lowStockThreshold, batchNo: product.batchNo,
            expiryDate: product.expiryDate ?? '', description: product.description,
        });
        setEditingId(product.id);
        setShowForm(true);
    };

    const handleDelete = async (id: number) => {
        await window.api.products.delete(id);
        await loadProducts();
        await loadMeta();
    };

    const updateField = <K extends keyof ProductFormData>(key: K, value: ProductFormData[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const getCategoryName = (id: number) => categories.find((c) => c.id === id)?.name ?? '—';
    const getUnitName = (id: number) => units.find((u) => u.id === id)?.shortName ?? '—';

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
                    <p className="text-muted-foreground">Manage products, categories, and stock levels</p>
                </div>
                <div className="flex items-center gap-2">
                    {lowStockProducts.length > 0 && (
                        <Button variant="outline" size="sm" onClick={() => setShowLowStock(!showLowStock)}
                            className={cn(showLowStock && 'border-orange-500 text-orange-500')}>
                            <AlertTriangle className="h-4 w-4 mr-1 text-orange-500" />
                            {lowStockProducts.length} Low Stock
                        </Button>
                    )}
                    <Button onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}>
                        <Plus className="h-4 w-4 mr-1" /> Add Product
                    </Button>
                </div>
            </div>

            {/* Low Stock Alert Panel */}
            {showLowStock && lowStockProducts.length > 0 && (
                <Card className="border-orange-500/30 bg-orange-500/5">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base text-orange-500 flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" /> Low Stock Products
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {lowStockProducts.map((p) => (
                                <div key={p.id} className="flex items-center justify-between rounded-lg border border-orange-500/20 bg-background p-3">
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium truncate">{p.name}</p>
                                        <p className="text-xs text-muted-foreground">{getUnitName(p.unitId)}</p>
                                    </div>
                                    <span className="text-lg font-bold text-orange-500 ml-2">{p.stockQty}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Product Form Modal */}
            {showForm && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <CardTitle className="text-lg">{editingId ? 'Edit Product' : 'New Product'}</CardTitle>
                        <Button variant="ghost" size="icon" onClick={() => { setShowForm(false); setEditingId(null); }}>
                            <X className="h-4 w-4" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label>Product Name *</Label>
                                <Input value={form.name} onChange={(e) => updateField('name', e.target.value)} required placeholder="e.g. Wireless Mouse" />
                            </div>
                            <div className="space-y-2">
                                <Label>SKU</Label>
                                <Input value={form.sku} onChange={(e) => updateField('sku', e.target.value)} placeholder="e.g. WM-001" />
                            </div>
                            <div className="space-y-2">
                                <Label>HSN Code</Label>
                                <Input value={form.hsnCode} onChange={(e) => updateField('hsnCode', e.target.value)} placeholder="e.g. 8471" />
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    value={form.categoryId} onChange={(e) => updateField('categoryId', Number(e.target.value))}>
                                    <option value={0}>Select category</option>
                                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label>Unit</Label>
                                <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    value={form.unitId} onChange={(e) => updateField('unitId', Number(e.target.value))}>
                                    <option value={0}>Select unit</option>
                                    {units.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>)}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label>GST Rate (%)</Label>
                                <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                    value={form.gstRate} onChange={(e) => updateField('gstRate', Number(e.target.value))}>
                                    {[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <Label>Purchase Price ($)</Label>
                                <Input type="number" step="0.01" value={form.purchasePrice} onChange={(e) => updateField('purchasePrice', Number(e.target.value))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Selling Price ($)</Label>
                                <Input type="number" step="0.01" value={form.sellingPrice} onChange={(e) => updateField('sellingPrice', Number(e.target.value))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Stock Quantity</Label>
                                <Input type="number" value={form.stockQty} onChange={(e) => updateField('stockQty', Number(e.target.value))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Low Stock Threshold</Label>
                                <Input type="number" value={form.lowStockThreshold} onChange={(e) => updateField('lowStockThreshold', Number(e.target.value))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Batch No</Label>
                                <Input value={form.batchNo} onChange={(e) => updateField('batchNo', e.target.value)} placeholder="Optional" />
                            </div>
                            <div className="space-y-2">
                                <Label>Expiry Date</Label>
                                <Input type="date" value={form.expiryDate} onChange={(e) => updateField('expiryDate', e.target.value)} />
                            </div>
                            <div className="md:col-span-3 space-y-2">
                                <Label>Description</Label>
                                <Input value={form.description} onChange={(e) => updateField('description', e.target.value)} placeholder="Optional description" />
                            </div>
                            <div className="md:col-span-3 flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</Button>
                                <Button type="submit">{editingId ? 'Update Product' : 'Create Product'}</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {/* Search */}
            <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-9" placeholder="Search products..." value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
                <p className="text-sm text-muted-foreground">{products?.total ?? 0} products</p>
            </div>

            {/* Products Table */}
            <Card>
                <CardContent className="p-0">
                    <div className="overflow-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/50">
                                    <th className="text-left p-3 font-medium">Product</th>
                                    <th className="text-left p-3 font-medium">SKU</th>
                                    <th className="text-left p-3 font-medium">Category</th>
                                    <th className="text-right p-3 font-medium">Purchase $</th>
                                    <th className="text-right p-3 font-medium">Selling $</th>
                                    <th className="text-right p-3 font-medium">GST</th>
                                    <th className="text-right p-3 font-medium">Stock</th>
                                    <th className="text-right p-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products?.items.map((p) => (
                                    <tr key={p.id} className="border-b hover:bg-accent/30 transition-colors">
                                        <td className="p-3">
                                            <div className="flex items-center gap-2">
                                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                                                    <Package className="h-4 w-4 text-primary" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{p.name}</p>
                                                    {p.batchNo && <p className="text-xs text-muted-foreground">Batch: {p.batchNo}</p>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-3 text-muted-foreground">{p.sku || '—'}</td>
                                        <td className="p-3 text-muted-foreground">{getCategoryName(p.categoryId)}</td>
                                        <td className="p-3 text-right">${p.purchasePrice.toLocaleString('en-US')}</td>
                                        <td className="p-3 text-right font-medium">${p.sellingPrice.toLocaleString('en-US')}</td>
                                        <td className="p-3 text-right">{p.gstRate}%</td>
                                        <td className="p-3 text-right">
                                            <span className={cn(
                                                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                                                p.stockQty <= p.lowStockThreshold ? 'bg-orange-500/10 text-orange-500' : 'bg-emerald-500/10 text-emerald-500'
                                            )}>
                                                {p.stockQty} {getUnitName(p.unitId)}
                                            </span>
                                        </td>
                                        <td className="p-3 text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(p)}>
                                                    <Edit className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(p.id)}>
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {(!products || products.items.length === 0) && (
                                    <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">
                                        <PackagePlus className="h-10 w-10 mx-auto mb-2 opacity-50" />
                                        <p>No products yet. Add your first product!</p>
                                    </td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {/* Pagination */}
                    {products && products.totalPages > 1 && (
                        <div className="flex items-center justify-between p-3 border-t">
                            <p className="text-xs text-muted-foreground">
                                Page {products.page} of {products.totalPages}
                            </p>
                            <div className="flex gap-1">
                                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm" disabled={page >= products.totalPages} onClick={() => setPage(page + 1)}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
