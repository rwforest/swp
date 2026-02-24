import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, Save, Building2 } from 'lucide-react';
import type { AppSettings } from '@swp/types';

export function SettingsPage(): React.ReactElement {
    const [settings, setSettings] = useState<AppSettings>({
        businessName: '',
        businessGstin: '',
        businessAddress: '',
        businessPhone: '',
        businessEmail: '',
        invoicePrefix: 'INV',
        currencySymbol: '$',
        financialYearStart: '04',
        theme: 'dark',
    });
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        window.api?.settings?.getAll().then((s: unknown) => {
            if (s && typeof s === 'object') setSettings(s as AppSettings);
        });
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        await window.api.settings.update(settings);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">Configure your business details and preferences</p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2"><Building2 className="h-5 w-5" /> Business Information</CardTitle>
                        <CardDescription>Your company details for invoices and reports</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2 space-y-2">
                            <Label>Business Name</Label>
                            <Input value={settings.businessName} onChange={(e) => setSettings({ ...settings, businessName: e.target.value })} placeholder="Your Business Name" />
                        </div>
                        <div className="space-y-2">
                            <Label>GSTIN</Label>
                            <Input value={settings.businessGstin} onChange={(e) => setSettings({ ...settings, businessGstin: e.target.value })} placeholder="22AAAAA0000A1Z5" />
                        </div>
                        <div className="space-y-2">
                            <Label>Phone</Label>
                            <Input value={settings.businessPhone} onChange={(e) => setSettings({ ...settings, businessPhone: e.target.value })} placeholder="+91..." />
                        </div>
                        <div className="space-y-2">
                            <Label>Email</Label>
                            <Input type="email" value={settings.businessEmail} onChange={(e) => setSettings({ ...settings, businessEmail: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label>Address</Label>
                            <Input value={settings.businessAddress} onChange={(e) => setSettings({ ...settings, businessAddress: e.target.value })} placeholder="Business address" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2"><Settings className="h-5 w-5" /> Invoice Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label>Invoice Prefix</Label>
                            <Input value={settings.invoicePrefix} onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })} placeholder="INV" />
                        </div>
                        <div className="space-y-2">
                            <Label>Currency Symbol</Label>
                            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                value={settings.currencySymbol} onChange={(e) => setSettings({ ...settings, currencySymbol: e.target.value })}>
                                <option value="$">USD ($)</option>
                                <option value="₹">INR (₹)</option>
                                <option value="€">EUR (€)</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label>Financial Year Start</Label>
                            <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                                value={settings.financialYearStart} onChange={(e) => setSettings({ ...settings, financialYearStart: e.target.value })}>
                                <option value="01">January</option>
                                <option value="04">April (India)</option>
                                <option value="07">July</option>
                                <option value="10">October</option>
                            </select>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end">
                    <Button type="submit" className="min-w-[140px]">
                        <Save className="h-4 w-4 mr-1" />
                        {saved ? 'Saved ✓' : 'Save Settings'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
