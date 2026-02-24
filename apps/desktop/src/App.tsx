import React, { useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { useThemeStore } from '@/store/theme.store';
import { LoginPage } from '@/modules/auth/LoginPage';
import { AppLayout } from '@/components/layout/AppLayout';
import { DashboardPage } from '@/modules/dashboard/DashboardPage';
import { InventoryPage } from '@/modules/inventory/InventoryPage';
import { InvoicesPage } from '@/modules/billing/InvoicesPage';
import { CustomersPage } from '@/modules/customers/CustomersPage';
import { SuppliersPage } from '@/modules/suppliers/SuppliersPage';
import { AccountingPage } from '@/modules/accounting/AccountingPage';
import { SettingsPage } from '@/modules/settings/SettingsPage';
import { BackupPage } from '@/modules/backup/BackupPage';
import { PlaceholderPage } from '@/components/shared/PlaceholderPage';

export function App(): React.ReactElement {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const theme = useThemeStore((s) => s.theme);

    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
    }, [theme]);

    if (!isAuthenticated) {
        return <LoginPage />;
    }

    return (
        <HashRouter>
            <Routes>
                <Route element={<AppLayout />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/invoices" element={<InvoicesPage />} />
                    <Route path="/purchases" element={<InvoicesPage />} />
                    <Route path="/inventory" element={<InventoryPage />} />
                    <Route path="/customers" element={<CustomersPage />} />
                    <Route path="/suppliers" element={<SuppliersPage />} />
                    <Route path="/accounting" element={<AccountingPage />} />
                    <Route path="/reports" element={<PlaceholderPage title="Reports" description="Generate P&L, Balance Sheet, and GST reports" />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/backup" element={<BackupPage />} />
                </Route>
            </Routes>
        </HashRouter>
    );
}
