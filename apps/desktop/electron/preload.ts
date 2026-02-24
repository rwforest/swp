import { contextBridge, ipcRenderer } from 'electron';

/**
 * Secure preload bridge.
 * Exposes a typed API to the renderer via contextBridge.
 * No direct access to Node.js apis from the renderer.
 */
const api = {
    // ─── Auth ─────────────────────────────────────────
    auth: {
        login: (username: string, password: string) =>
            ipcRenderer.invoke('auth:login', username, password),
        register: (input: { username: string; password: string; displayName: string; role: string }) =>
            ipcRenderer.invoke('auth:register', input),
        getUserCount: () => ipcRenderer.invoke('auth:user-count'),
    },

    // ─── Products ─────────────────────────────────────
    products: {
        list: (params?: Record<string, unknown>) => ipcRenderer.invoke('products:list', params),
        get: (id: number) => ipcRenderer.invoke('products:get', id),
        create: (input: Record<string, unknown>) => ipcRenderer.invoke('products:create', input),
        update: (input: Record<string, unknown>) => ipcRenderer.invoke('products:update', input),
        delete: (id: number) => ipcRenderer.invoke('products:delete', id),
        getLowStock: () => ipcRenderer.invoke('products:low-stock'),
        adjustStock: (id: number, adjustment: number) => ipcRenderer.invoke('products:adjust-stock', id, adjustment),
    },

    // ─── Categories ───────────────────────────────────
    categories: {
        list: () => ipcRenderer.invoke('categories:list'),
        create: (name: string, description?: string) => ipcRenderer.invoke('categories:create', name, description),
    },

    // ─── Units ────────────────────────────────────────
    units: {
        list: () => ipcRenderer.invoke('units:list'),
    },

    // ─── Customers ────────────────────────────────────
    customers: {
        list: (params?: Record<string, unknown>) => ipcRenderer.invoke('customers:list', params),
        get: (id: number) => ipcRenderer.invoke('customers:get', id),
        create: (input: Record<string, unknown>) => ipcRenderer.invoke('customers:create', input),
        update: (input: Record<string, unknown>) => ipcRenderer.invoke('customers:update', input),
        delete: (id: number) => ipcRenderer.invoke('customers:delete', id),
        count: () => ipcRenderer.invoke('customers:count'),
    },

    // ─── Suppliers ────────────────────────────────────
    suppliers: {
        list: (params?: Record<string, unknown>) => ipcRenderer.invoke('suppliers:list', params),
        create: (input: Record<string, unknown>) => ipcRenderer.invoke('suppliers:create', input),
        update: (input: Record<string, unknown>) => ipcRenderer.invoke('suppliers:update', input),
        delete: (id: number) => ipcRenderer.invoke('suppliers:delete', id),
    },

    // ─── Invoices ─────────────────────────────────────
    invoices: {
        list: (params?: Record<string, unknown>) => ipcRenderer.invoke('invoices:list', params),
        get: (id: number) => ipcRenderer.invoke('invoices:get', id),
        getItems: (invoiceId: number) => ipcRenderer.invoke('invoices:get-items', invoiceId),
        create: (input: Record<string, unknown>, prefix: string) => ipcRenderer.invoke('invoices:create', input, prefix),
        delete: (id: number) => ipcRenderer.invoke('invoices:delete', id),
        getRecent: (limit?: number) => ipcRenderer.invoke('invoices:recent', limit),
        getSalesTotal: (filter: Record<string, unknown>) => ipcRenderer.invoke('invoices:sales-total', filter),
        getPurchasesTotal: (filter: Record<string, unknown>) => ipcRenderer.invoke('invoices:purchases-total', filter),
        getMonthlySales: (year: number) => ipcRenderer.invoke('invoices:monthly-sales', year),
    },

    // ─── Payments ─────────────────────────────────────
    payments: {
        create: (invoiceId: number, amount: number, date: string, mode: string, reference?: string) =>
            ipcRenderer.invoke('payments:create', invoiceId, amount, date, mode, reference),
        byInvoice: (invoiceId: number) => ipcRenderer.invoke('payments:by-invoice', invoiceId),
    },

    // ─── Expenses ─────────────────────────────────────
    expenses: {
        list: (filter?: Record<string, unknown>) => ipcRenderer.invoke('expenses:list', filter),
        create: (input: Record<string, unknown>) => ipcRenderer.invoke('expenses:create', input),
        getTotal: (filter: Record<string, unknown>) => ipcRenderer.invoke('expenses:total', filter),
        getBreakdown: (filter: Record<string, unknown>) => ipcRenderer.invoke('expenses:breakdown', filter),
        delete: (id: number) => ipcRenderer.invoke('expenses:delete', id),
    },

    // ─── Ledger ───────────────────────────────────────
    ledger: {
        getAll: (filter?: Record<string, unknown>) => ipcRenderer.invoke('ledger:list', filter),
    },

    // ─── Settings ─────────────────────────────────────
    settings: {
        getAll: () => ipcRenderer.invoke('settings:get-all'),
        update: (settings: Record<string, unknown>) => ipcRenderer.invoke('settings:update', settings),
    },

    // ─── Backup ───────────────────────────────────────
    backup: {
        create: () => ipcRenderer.invoke('backup:create'),
        restore: () => ipcRenderer.invoke('backup:restore'),
    },
};

contextBridge.exposeInMainWorld('api', api);

// Type declaration for renderer
export type ElectronAPI = typeof api;
