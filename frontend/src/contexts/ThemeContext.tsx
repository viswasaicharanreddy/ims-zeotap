import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export const lightTheme = {
  bg1: '#ffffff',
  bg2: '#f9fafb',
  bg3: '#f3f4f6',
  border: '#e5e7eb',
  text1: '#111827',
  text2: '#6b7280',
  text3: '#9ca3af',
  primary: '#3b82f6',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  p0: '#dc2626',
  p1: '#f97316',
  p2: '#eab308',
  p3: '#22c55e',
  open: '#dc2626',
};

export const darkTheme = {
  bg1: '#0f172a',
  bg2: '#1e293b',
  bg3: '#334155',
  border: '#475569',
  text1: '#f1f5f9',
  text2: '#cbd5e1',
  text3: '#94a3b8',
  primary: '#60a5fa',
  success: '#34d399',
  warning: '#fbbf24',
  error: '#f87171',
  p0: '#ff6b6b',
  p1: '#ffa94d',
  p2: '#ffd93d',
  p3: '#6bcf7f',
  open: '#ff6b6b',
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('theme') as Theme | null;
    return saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });

  useEffect(() => {
    localStorage.setItem('theme', theme);
    const root = document.documentElement;
    const selectedTheme = theme === 'dark' ? darkTheme : lightTheme;

    Object.entries(selectedTheme).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });

    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = () => {
    setThemeState(prev => prev === 'light' ? 'dark' : 'light');
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
