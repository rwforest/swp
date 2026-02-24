import { create } from 'zustand';
import type { User } from '@swp/types';

interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    login: (username: string, password: string) => Promise<boolean>;
    register: (username: string, password: string, displayName: string, role: string) => Promise<boolean>;
    logout: () => void;
    clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,

    login: async (username, password) => {
        set({ isLoading: true, error: null });
        try {
            const result = await window.api.auth.login(username, password);
            if (result.success) {
                set({ user: result.data, isAuthenticated: true, isLoading: false });
                return true;
            }
            set({ error: result.error ?? 'Login failed', isLoading: false });
            return false;
        } catch {
            set({ error: 'An unexpected error occurred', isLoading: false });
            return false;
        }
    },

    register: async (username, password, displayName, role) => {
        set({ isLoading: true, error: null });
        try {
            const result = await window.api.auth.register({ username, password, displayName, role });
            if (result.success) {
                set({ user: result.data, isAuthenticated: true, isLoading: false });
                return true;
            }
            set({ error: result.error ?? 'Registration failed', isLoading: false });
            return false;
        } catch {
            set({ error: 'An unexpected error occurred', isLoading: false });
            return false;
        }
    },

    logout: () => {
        set({ user: null, isAuthenticated: false, error: null });
    },

    clearError: () => set({ error: null }),
}));
