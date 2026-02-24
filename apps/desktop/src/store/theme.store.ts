import { create } from 'zustand';

interface ThemeState {
    theme: 'light' | 'dark';
    toggleTheme: () => void;
    setTheme: (theme: 'light' | 'dark') => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
    theme: (localStorage.getItem('swp-theme') as 'light' | 'dark') ?? 'dark',

    toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('swp-theme', next);
        document.documentElement.classList.toggle('dark', next === 'dark');
        set({ theme: next });
    },

    setTheme: (theme) => {
        localStorage.setItem('swp-theme', theme);
        document.documentElement.classList.toggle('dark', theme === 'dark');
        set({ theme });
    },
}));
