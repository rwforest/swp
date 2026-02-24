import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Area, AreaChart,
} from 'recharts';
import {
    DollarSign, TrendingUp, TrendingDown, Package, Users,
    FileText, AlertTriangle, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
    title: string;
    value: string;
    change?: string;
    trend?: 'up' | 'down' | 'neutral';
    icon: React.ElementType;
    color: string;
}

function StatCard({ title, value, change, trend, icon: Icon, color }: StatCardProps): React.ReactElement {
    return (
        <Card className="group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5">
            <div className={cn('absolute inset-0 opacity-5', color)} />
            <CardContent className="p-6">
                <div className="flex items-center justify-between">
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-muted-foreground">{title}</p>
                        <p className="text-2xl font-bold tracking-tight">{value}</p>
                        {change && (
                            <div className={cn(
                                'flex items-center gap-1 text-xs font-medium',
                                trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground'
                            )}>
                                {trend === 'up' ? <ArrowUpRight className="h-3 w-3" /> : trend === 'down' ? <ArrowDownRight className="h-3 w-3" /> : null}
                                {change}
                            </div>
                        )}
                    </div>
                    <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl transition-transform group-hover:scale-110', color)}>
                        <Icon className="h-6 w-6 text-white" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

const CHART_COLORS = [
    'hsl(262, 83%, 58%)',
    'hsl(173, 58%, 39%)',
    'hsl(43, 96%, 56%)',
    'hsl(27, 87%, 67%)',
    'hsl(197, 37%, 24%)',
    'hsl(340, 75%, 55%)',
];

export function DashboardPage(): React.ReactElement {
    const [data, setData] = useState({
        salesToday: 0,
        salesMonth: 0,
        purchasesMonth: 0,
        expensesMonth: 0,
        totalCustomers: 0,
        lowStockCount: 0,
        recentInvoices: [] as Array<{ invoiceNo: string; total: number; date: string; status: string; type: string }>,
        monthlySales: [] as Array<{ month: string; amount: number }>,
        expenseBreakdown: {} as Record<string, number>,
    });

    useEffect(() => {
        loadDashboard();
    }, []);

    async function loadDashboard(): Promise<void> {
        const now = new Date();
        const today = now.toISOString().split('T')[0]!;
        const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        const yearStart = `${now.getFullYear()}-01-01`;
        const yearEnd = `${now.getFullYear()}-12-31`;

        const [salesToday, salesMonth, purchasesMonth, expensesMonth, totalCustomers, lowStock, recentInvoices, monthlySales, expenseBreakdown] =
            await Promise.all([
                window.api.invoices.getSalesTotal({ startDate: today, endDate: today }),
                window.api.invoices.getSalesTotal({ startDate: monthStart, endDate: today }),
                window.api.invoices.getPurchasesTotal({ startDate: monthStart, endDate: today }),
                window.api.expenses.getTotal({ startDate: monthStart, endDate: today }),
                window.api.customers.count(),
                window.api.products.getLowStock(),
                window.api.invoices.getRecent(8),
                window.api.invoices.getMonthlySales(now.getFullYear()),
                window.api.expenses.getBreakdown({ startDate: yearStart, endDate: yearEnd }),
            ]);

        setData({
            salesToday: salesToday as number,
            salesMonth: salesMonth as number,
            purchasesMonth: purchasesMonth as number,
            expensesMonth: expensesMonth as number,
            totalCustomers: totalCustomers as number,
            lowStockCount: (lowStock as unknown[]).length,
            recentInvoices: recentInvoices as typeof data.recentInvoices,
            monthlySales: monthlySales as typeof data.monthlySales,
            expenseBreakdown: expenseBreakdown as Record<string, number>,
        });
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const salesChartData = monthNames.map((name, i) => {
        const found = data.monthlySales.find((s) => parseInt(s.month, 10) === i + 1);
        return { month: name, amount: found?.amount ?? 0 };
    });

    const expenseChartData = Object.entries(data.expenseBreakdown).map(([name, value]) => ({
        name: name.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        value,
    }));

    const profit = data.salesMonth - data.purchasesMonth - data.expensesMonth;

    const formatCurrency = (val: number): string => `$${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;

    return (
        <div className="space-y-6">
            {/* Page header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">Welcome back! Here's your business overview.</p>
            </div>

            {/* Stat cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title="Sales Today"
                    value={formatCurrency(data.salesToday)}
                    change="+12% from yesterday"
                    trend="up"
                    icon={DollarSign}
                    color="bg-primary"
                />
                <StatCard
                    title="Monthly Sales"
                    value={formatCurrency(data.salesMonth)}
                    change="+8% from last month"
                    trend="up"
                    icon={TrendingUp}
                    color="bg-emerald-500"
                />
                <StatCard
                    title="Monthly Expenses"
                    value={formatCurrency(data.expensesMonth)}
                    change="-3% from last month"
                    trend="down"
                    icon={TrendingDown}
                    color="bg-orange-500"
                />
                <StatCard
                    title="Net Profit"
                    value={formatCurrency(profit)}
                    trend={profit >= 0 ? 'up' : 'down'}
                    icon={DollarSign}
                    color="bg-blue-500"
                />
            </div>

            {/* Charts section */}
            <div className="grid gap-6 lg:grid-cols-7">
                {/* Revenue chart */}
                <Card className="lg:col-span-4">
                    <CardHeader>
                        <CardTitle className="text-lg">Revenue Overview</CardTitle>
                        <CardDescription>Monthly sales for {new Date().getFullYear()}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={salesChartData}>
                                    <defs>
                                        <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(262, 83%, 58%)" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="hsl(262, 83%, 58%)" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                                    <XAxis dataKey="month" className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                                    <YAxis className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'hsl(var(--card))',
                                            border: '1px solid hsl(var(--border))',
                                            borderRadius: '8px',
                                            color: 'hsl(var(--foreground))',
                                        }}
                                        formatter={(value: number) => [formatCurrency(value), 'Sales']}
                                    />
                                    <Area type="monotone" dataKey="amount" stroke="hsl(262, 83%, 58%)" fill="url(#salesGradient)" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Expense breakdown */}
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle className="text-lg">Expense Breakdown</CardTitle>
                        <CardDescription>This year's expenses by category</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[300px]">
                            {expenseChartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={expenseChartData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={90}
                                            paddingAngle={4}
                                            dataKey="value"
                                        >
                                            {expenseChartData.map((_, i) => (
                                                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'hsl(var(--card))',
                                                border: '1px solid hsl(var(--border))',
                                                borderRadius: '8px',
                                                color: 'hsl(var(--foreground))',
                                            }}
                                            formatter={(value: number) => [formatCurrency(value)]}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
                                    No expense data yet
                                </div>
                            )}
                        </div>
                        {/* Legend */}
                        <div className="mt-2 flex flex-wrap gap-3 justify-center">
                            {expenseChartData.map((item, i) => (
                                <div key={item.name} className="flex items-center gap-1.5 text-xs">
                                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                                    <span className="text-muted-foreground">{item.name}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Bottom section */}
            <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent invoices */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div>
                            <CardTitle className="text-lg">Recent Invoices</CardTitle>
                            <CardDescription>Latest transactions</CardDescription>
                        </div>
                        <FileText className="h-5 w-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        {data.recentInvoices.length > 0 ? (
                            <div className="space-y-3">
                                {data.recentInvoices.map((inv) => (
                                    <div key={inv.invoiceNo} className="flex items-center justify-between rounded-lg border border-border/50 p-3 transition-colors hover:bg-accent/50">
                                        <div>
                                            <p className="text-sm font-medium">{inv.invoiceNo}</p>
                                            <p className="text-xs text-muted-foreground">{inv.date}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold">{formatCurrency(inv.total)}</p>
                                            <span className={cn(
                                                'inline-block rounded-full px-2 py-0.5 text-[10px] font-medium uppercase',
                                                inv.status === 'paid' ? 'bg-emerald-500/10 text-emerald-500' :
                                                    inv.status === 'partial' ? 'bg-orange-500/10 text-orange-500' :
                                                        inv.status === 'draft' ? 'bg-muted text-muted-foreground' :
                                                            'bg-blue-500/10 text-blue-500'
                                            )}>
                                                {inv.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                                No invoices yet. Create your first invoice!
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Quick stats / Alerts */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div>
                            <CardTitle className="text-lg">Quick Stats</CardTitle>
                            <CardDescription>Important metrics at a glance</CardDescription>
                        </div>
                        <AlertTriangle className="h-5 w-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between rounded-lg border border-border/50 p-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                                        <Users className="h-5 w-5 text-primary" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium">Total Customers</p>
                                        <p className="text-xs text-muted-foreground">Active accounts</p>
                                    </div>
                                </div>
                                <p className="text-2xl font-bold">{data.totalCustomers}</p>
                            </div>

                            <div className="flex items-center justify-between rounded-lg border border-border/50 p-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
                                        <Package className="h-5 w-5 text-orange-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium">Low Stock Alerts</p>
                                        <p className="text-xs text-muted-foreground">Products below threshold</p>
                                    </div>
                                </div>
                                <p className={cn('text-2xl font-bold', data.lowStockCount > 0 && 'text-orange-500')}>
                                    {data.lowStockCount}
                                </p>
                            </div>

                            <div className="flex items-center justify-between rounded-lg border border-border/50 p-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10">
                                        <TrendingUp className="h-5 w-5 text-emerald-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium">Purchases This Month</p>
                                        <p className="text-xs text-muted-foreground">Total procurement</p>
                                    </div>
                                </div>
                                <p className="text-2xl font-bold">{formatCurrency(data.purchasesMonth)}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
