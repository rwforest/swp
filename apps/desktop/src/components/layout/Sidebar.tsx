import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useSidebarStore } from '@/store/sidebar.store';
import { useAuthStore } from '@/store/auth.store';
import { useThemeStore } from '@/store/theme.store';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
    BarChart3, LayoutDashboard, FileText, ShoppingCart, Package,
    Users, Building2, Calculator, TrendingUp, Settings, Database,
    ChevronLeft, ChevronRight, Sun, Moon, LogOut, Menu,
} from 'lucide-react';

interface NavItem {
    icon: React.ElementType;
    label: string;
    to: string;
}

const mainNavItems: NavItem[] = [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/' },
    { icon: FileText, label: 'Sales & Invoices', to: '/invoices' },
    { icon: ShoppingCart, label: 'Purchases', to: '/purchases' },
    { icon: Package, label: 'Inventory', to: '/inventory' },
    { icon: Users, label: 'Customers', to: '/customers' },
    { icon: Building2, label: 'Suppliers', to: '/suppliers' },
];

const bottomNavItems: NavItem[] = [
    { icon: Calculator, label: 'Accounting', to: '/accounting' },
    { icon: TrendingUp, label: 'Reports', to: '/reports' },
    { icon: Settings, label: 'Settings', to: '/settings' },
    { icon: Database, label: 'Backup', to: '/backup' },
];

export function Sidebar(): React.ReactElement {
    const { isCollapsed, toggle } = useSidebarStore();
    const { user, logout } = useAuthStore();
    const { theme, toggleTheme } = useThemeStore();

    return (
        <TooltipProvider delayDuration={0}>
            <aside
                className={cn(
                    'flex flex-col border-r border-border/50 bg-card/50 backdrop-blur-sm transition-sidebar overflow-hidden',
                    isCollapsed ? 'w-[68px]' : 'w-[240px]'
                )}
            >
                {/* Header */}
                <div className="flex h-14 items-center gap-3 px-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <BarChart3 className="h-4 w-4" />
                    </div>
                    {!isCollapsed && (
                        <div className="flex flex-col overflow-hidden">
                            <span className="text-sm font-bold truncate">SWP</span>
                            <span className="text-[10px] text-muted-foreground truncate">Business Accounting</span>
                        </div>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        className={cn('ml-auto h-7 w-7 shrink-0', isCollapsed && 'ml-0')}
                        onClick={toggle}
                    >
                        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                    </Button>
                </div>

                <Separator />

                {/* Main nav */}
                <nav className="flex-1 space-y-1 p-2 overflow-y-auto">
                    {mainNavItems.map((item) => (
                        <SidebarNavItem key={item.to} item={item} isCollapsed={isCollapsed} />
                    ))}

                    <Separator className="my-3" />

                    {bottomNavItems.map((item) => (
                        <SidebarNavItem key={item.to} item={item} isCollapsed={isCollapsed} />
                    ))}
                </nav>

                <Separator />

                {/* Footer */}
                <div className="space-y-1 p-2">
                    {/* Theme toggle */}
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                onClick={toggleTheme}
                                className={cn(
                                    'flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors',
                                    isCollapsed && 'justify-center px-0'
                                )}
                            >
                                {theme === 'dark' ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
                                {!isCollapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
                            </button>
                        </TooltipTrigger>
                        {isCollapsed && <TooltipContent side="right">Toggle Theme</TooltipContent>}
                    </Tooltip>

                    {/* User & Logout */}
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                onClick={logout}
                                className={cn(
                                    'flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors',
                                    isCollapsed && 'justify-center px-0'
                                )}
                            >
                                <LogOut className="h-4 w-4 shrink-0" />
                                {!isCollapsed && (
                                    <div className="flex flex-col overflow-hidden text-left">
                                        <span className="truncate font-medium text-foreground">{user?.displayName}</span>
                                        <span className="truncate text-xs capitalize">{user?.role}</span>
                                    </div>
                                )}
                            </button>
                        </TooltipTrigger>
                        {isCollapsed && <TooltipContent side="right">Logout ({user?.displayName})</TooltipContent>}
                    </Tooltip>
                </div>
            </aside>
        </TooltipProvider>
    );
}

function SidebarNavItem({ item, isCollapsed }: { item: NavItem; isCollapsed: boolean }): React.ReactElement {
    const Icon = item.icon;

    if (isCollapsed) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                            cn(
                                'flex items-center justify-center rounded-md p-2 transition-all duration-200',
                                isActive
                                    ? 'bg-primary/10 text-primary shadow-sm'
                                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                            )
                        }
                    >
                        <Icon className="h-4 w-4" />
                    </NavLink>
                </TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
        );
    }

    return (
        <NavLink
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
                cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-all duration-200',
                    isActive
                        ? 'bg-primary/10 text-primary font-medium shadow-sm'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )
            }
        >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
        </NavLink>
    );
}
