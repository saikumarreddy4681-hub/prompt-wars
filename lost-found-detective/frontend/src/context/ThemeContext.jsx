import { createContext, useContext, useEffect, useState } from 'react';

export const WEBSITE_THEMES = [
  {
    id: 'cyber-navy',
    name: 'Cyber Navy',
    badge: 'Default',
    swatches: ['#080D1B', '#3B82F6', '#22D3EE'],
  },
  {
    id: 'aurora-emerald',
    name: 'Aurora Emerald',
    badge: 'Campus',
    swatches: ['#051311', '#10B981', '#22D3EE'],
  },
  {
    id: 'royal-midnight',
    name: 'Royal Midnight',
    badge: 'Neon',
    swatches: ['#0C091D', '#8B5CF6', '#EC4899'],
  },
  {
    id: 'arctic-light',
    name: 'Arctic Daylight',
    badge: 'Light',
    swatches: ['#F1F5F9', '#2563EB', '#0F172A'],
  },
];

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem('lfd_theme') || 'cyber-navy');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'arctic-light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    localStorage.setItem('lfd_theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: WEBSITE_THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
};
