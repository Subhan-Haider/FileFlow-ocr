'use client';

import React from 'react';
import { useTheme } from './ThemeProvider';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`p-1.5 sm:p-2 rounded-btn transition-colors border border-[#E4EBE6] dark:border-[#1E2D27] bg-white dark:bg-[#131D19] hover:bg-[#F7F9F7] dark:hover:bg-[#1C2C25] text-[#172B25] dark:text-[#F0F5F2] shadow-soft ${className}`}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-amber-400 animate-fade-in" strokeWidth={1.75} />
      ) : (
        <Moon className="w-4 h-4 text-[#16865B] animate-fade-in" strokeWidth={1.75} />
      )}
    </button>
  );
}
