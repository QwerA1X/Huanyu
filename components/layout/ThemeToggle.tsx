import React, { useState, useCallback } from 'react';
import { SunIcon } from './icons/SunIcon';
import { MoonIcon } from './icons/MoonIcon';

const STORAGE_KEY = 'lu-one-theme';

const isDark = (): boolean =>
  document.documentElement.classList.contains('dark');

const hasManualPreference = (): boolean =>
  localStorage.getItem(STORAGE_KEY) !== null;

export const ThemeToggle: React.FC<{ className?: string }> = ({ className }) => {
  const [dark, setDark] = useState(isDark);

  const toggleTheme = useCallback(() => {
    const nextDark = !dark;
    setDark(nextDark);

    if (nextDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
      localStorage.setItem(STORAGE_KEY, 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
      localStorage.setItem(STORAGE_KEY, 'light');
    }
  }, [dark]);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={className}
      aria-label={dark ? '切换到浅色模式' : '切换到深色模式'}
      title={dark ? '浅色模式' : '深色模式'}
    >
      {dark ? (
        <SunIcon className="w-5 h-5" />
      ) : (
        <MoonIcon className="w-5 h-5" />
      )}
    </button>
  );
};

export { hasManualPreference };
