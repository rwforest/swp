import { ipcMain, dialog, app } from 'electron';
import fs from 'fs';
import path from 'path';
import {
    UserRepository,
    ProductRepository,
    CategoryRepository,
    UnitRepository,
    InvoiceRepository,
    PaymentRepository,
    CustomerRepository,
    SupplierRepository,
    ExpenseRepository,
    LedgerRepository,
    SettingsRepository,
    getDefaultDbPath,
} from '@swp/database';
import type { PaymentMode } from '@swp/types';

/**
 * Register all IPC handlers with whitelisted channels.
 * Each handler delegates to the appropriate repository.
 */
export function registerIpcHandlers(): void {
    // ─── Auth ───────────────────────────────────────────
    ipcMain.handle('auth:login', (_e, username: string, password: string) => {
        const user = UserRepository.verifyPassword(username, password);
        if (!user) return { success: false, error: 'Invalid credentials' };
        return { success: true, data: user };
    });

    ipcMain.handle('auth:register', (_e, input) => {
        try {
            const user = UserRepository.create(input);
            return { success: true, data: user };
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Registration failed';
            return { success: false, error: message };
        }
    });

    ipcMain.handle('auth:user-count', () => {
        return UserRepository.count();
    });

    // ─── Products ───────────────────────────────────────
    ipcMain.handle('products:list', (_e, params) => {
        return ProductRepository.findAll(params);
    });

    ipcMain.handle('products:get', (_e, id: number) => {
        return ProductRepository.findById(id);
    });

    ipcMain.handle('products:create', (_e, input) => {
        return ProductRepository.create(input);
    });

    ipcMain.handle('products:update', (_e, input) => {
        return ProductRepository.update(input);
    });

    ipcMain.handle('products:delete', (_e, id: number) => {
        return ProductRepository.delete(id);
    });

    ipcMain.handle('products:low-stock', () => {
        return ProductRepository.findLowStock();
    });

    ipcMain.handle('products:adjust-stock', (_e, id: number, adjustment: number) => {
        return ProductRepository.adjustStock(id, adjustment);
    });

    // ─── Categories ─────────────────────────────────────
    ipcMain.handle('categories:list', () => {
        return CategoryRepository.findAll();
    });

    ipcMain.handle('categories:create', (_e, name: string, description?: string) => {
        return CategoryRepository.create(name, description);
    });

    // ─── Units ──────────────────────────────────────────
    ipcMain.handle('units:list', () => {
        return UnitRepository.findAll();
    });

    // ─── Customers ──────────────────────────────────────
    ipcMain.handle('customers:list', (_e, params) => {
        return CustomerRepository.findAll(params);
    });

    ipcMain.handle('customers:get', (_e, id: number) => {
        return CustomerRepository.findById(id);
    });

    ipcMain.handle('customers:create', (_e, input) => {
        return CustomerRepository.create(input);
    });

    ipcMain.handle('customers:update', (_e, input: { id: number;[key: string]: unknown }) => {
        const { id, ...rest } = input;
        return CustomerRepository.update(id, rest);
    });

    ipcMain.handle('customers:delete', (_e, id: number) => {
        return CustomerRepository.delete(id);
    });

    ipcMain.handle('customers:count', () => {
        return CustomerRepository.count();
    });

    // ─── Suppliers ──────────────────────────────────────
    ipcMain.handle('suppliers:list', (_e, params) => {
        return SupplierRepository.findAll(params);
    });

    ipcMain.handle('suppliers:create', (_e, input) => {
        return SupplierRepository.create(input);
    });

    ipcMain.handle('suppliers:delete', (_e, id: number) => {
        return SupplierRepository.delete(id);
    });

    ipcMain.handle('suppliers:update', (_e, input: { id: number;[key: string]: unknown }) => {
        const { id, ...rest } = input;
        return SupplierRepository.update(id, rest);
    });

    // ─── Invoices ───────────────────────────────────────
    ipcMain.handle('invoices:list', (_e, params) => {
        return InvoiceRepository.findAll(params);
    });

    ipcMain.handle('invoices:get', (_e, id: number) => {
        return InvoiceRepository.findById(id);
    });

    ipcMain.handle('invoices:get-items', (_e, invoiceId: number) => {
        return InvoiceRepository.findItems(invoiceId);
    });

    ipcMain.handle('invoices:create', (_e, input, prefix: string) => {
        const invoiceNo = InvoiceRepository.generateInvoiceNo(prefix, input.type);
        return InvoiceRepository.create(input, invoiceNo);
    });

    ipcMain.handle('invoices:delete', (_e, id: number) => {
        return InvoiceRepository.delete(id);
    });

    ipcMain.handle('invoices:recent', (_e, limit?: number) => {
        return InvoiceRepository.getRecent(limit);
    });

    ipcMain.handle('invoices:sales-total', (_e, filter) => {
        return InvoiceRepository.getSalesTotal(filter);
    });

    ipcMain.handle('invoices:purchases-total', (_e, filter) => {
        return InvoiceRepository.getPurchasesTotal(filter);
    });

    ipcMain.handle('invoices:monthly-sales', (_e, year: number) => {
        return InvoiceRepository.getMonthlySales(year);
    });

    // ─── Payments ───────────────────────────────────────
    ipcMain.handle('payments:create', (_e, invoiceId: number, amount: number, date: string, mode: PaymentMode, reference?: string) => {
        return PaymentRepository.create(invoiceId, amount, date, mode, reference);
    });

    ipcMain.handle('payments:by-invoice', (_e, invoiceId: number) => {
        return PaymentRepository.findByInvoice(invoiceId);
    });

    // ─── Expenses ───────────────────────────────────────
    ipcMain.handle('expenses:list', (_e, filter) => {
        return ExpenseRepository.findAll(filter);
    });

    ipcMain.handle('expenses:create', (_e, input) => {
        return ExpenseRepository.create(input);
    });

    ipcMain.handle('expenses:total', (_e, filter) => {
        return ExpenseRepository.getTotal(filter);
    });

    ipcMain.handle('expenses:breakdown', (_e, filter) => {
        return ExpenseRepository.getBreakdown(filter);
    });

    ipcMain.handle('expenses:delete', (_e, id: number) => {
        return ExpenseRepository.delete(id);
    });

    // ─── Settings ───────────────────────────────────────
    ipcMain.handle('settings:get-all', () => {
        return SettingsRepository.getAll();
    });

    ipcMain.handle('settings:update', (_e, settings) => {
        SettingsRepository.updateAll(settings);
        return SettingsRepository.getAll();
    });

    // ─── Ledger ─────────────────────────────────────────
    ipcMain.handle('ledger:list', (_e, filter) => {
        return LedgerRepository.findAll(filter);
    });

    // ─── Backup ────────────────────────────────────────
    ipcMain.handle('backup:create', async () => {
        const result = await dialog.showSaveDialog({
            title: 'Save Backup',
            defaultPath: `swp-backup-${new Date().toISOString().split('T')[0]}.db`,
            filters: [{ name: 'SQLite Database', extensions: ['db'] }],
        });
        if (result.canceled || !result.filePath) return { success: false };
        const srcPath = getDefaultDbPath(app.getPath('userData'));
        fs.copyFileSync(srcPath, result.filePath);
        return { success: true, path: result.filePath };
    });

    ipcMain.handle('backup:restore', async () => {
        const result = await dialog.showOpenDialog({
            title: 'Restore Backup',
            filters: [{ name: 'SQLite Database', extensions: ['db'] }],
            properties: ['openFile'],
        });
        if (result.canceled || result.filePaths.length === 0) return { success: false };
        const destPath = getDefaultDbPath(app.getPath('userData'));
        fs.copyFileSync(result.filePaths[0]!, destPath);
        return { success: true, message: 'Backup restored. Please restart the application.' };
    });
}
