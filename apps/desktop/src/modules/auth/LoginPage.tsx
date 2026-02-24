import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, Eye, EyeOff } from 'lucide-react';

export function LoginPage(): React.ReactElement {
    const { login, register, isLoading, error, clearError } = useAuthStore();
    const [isRegister, setIsRegister] = useState(false);
    const [needsSetup, setNeedsSetup] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        // Check if any user exists — only in Electron context
        window.api?.auth?.getUserCount().then((count: number) => {
            if (count === 0) {
                setNeedsSetup(true);
                setIsRegister(true);
            }
        });
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        clearError();
        if (isRegister) {
            await register(username, password, displayName || username, 'admin');
        } else {
            await login(username, password);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
            {/* Background decoration */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
                <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-chart-2/10 blur-3xl" />
            </div>

            <div className="relative w-full max-w-md px-4">
                {/* Logo */}
                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/25">
                        <BarChart3 className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h1 className="text-3xl font-bold gradient-text">SWP</h1>
                    <p className="mt-1 text-sm text-muted-foreground">Business Accounting & Billing</p>
                </div>

                <Card className="border-border/50 shadow-xl">
                    <CardHeader className="text-center">
                        <CardTitle className="text-xl">
                            {needsSetup ? 'Welcome! Create Admin Account' : isRegister ? 'Create Account' : 'Sign In'}
                        </CardTitle>
                        <CardDescription>
                            {needsSetup
                                ? 'Set up your admin account to get started'
                                : isRegister
                                    ? 'Create a new account'
                                    : 'Enter your credentials to continue'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {isRegister && (
                                <div className="space-y-2">
                                    <Label htmlFor="displayName">Display Name</Label>
                                    <Input
                                        id="displayName"
                                        placeholder="Your name"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        autoFocus={isRegister}
                                    />
                                </div>
                            )}
                            <div className="space-y-2">
                                <Label htmlFor="username">Username</Label>
                                <Input
                                    id="username"
                                    placeholder="Enter username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    required
                                    autoFocus={!isRegister}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Enter password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                                    {error}
                                </div>
                            )}

                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? (
                                    <span className="flex items-center gap-2">
                                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                        {isRegister ? 'Creating...' : 'Signing in...'}
                                    </span>
                                ) : isRegister ? (
                                    'Create Account'
                                ) : (
                                    'Sign In'
                                )}
                            </Button>

                            {!needsSetup && (
                                <p className="text-center text-sm text-muted-foreground">
                                    {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
                                    <button
                                        type="button"
                                        onClick={() => { setIsRegister(!isRegister); clearError(); }}
                                        className="text-primary hover:underline font-medium"
                                    >
                                        {isRegister ? 'Sign In' : 'Register'}
                                    </button>
                                </p>
                            )}
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
