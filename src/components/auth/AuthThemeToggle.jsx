import React, { useState } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { THEME_MODES } from '../../constants';
import { applyThemeToDocument, getLocalTheme, normalizeTheme, setLocalTheme } from '../../utils/theme';
import { cn } from '../../utils/cn';

const THEME_CYCLE = {
  [THEME_MODES.LIGHT]: THEME_MODES.DARK,
  [THEME_MODES.DARK]: THEME_MODES.AUTO,
  [THEME_MODES.AUTO]: THEME_MODES.LIGHT,
};

const THEME_ICONS = {
  [THEME_MODES.LIGHT]: Sun,
  [THEME_MODES.DARK]: Moon,
  [THEME_MODES.AUTO]: Monitor,
};

/**
 * Theme toggle for auth pages (no app Layout / sidebar).
 * `inline` places it in the page flow (AuthLayout header) instead of fixed to the corner.
 */
const AuthThemeToggle = ({ inline = false }) => {
  const [theme, setTheme] = useState(() => getLocalTheme());

  const handleToggle = () => {
    const current = normalizeTheme(theme);
    const next = THEME_CYCLE[current] || THEME_MODES.LIGHT;
    setTheme(next);
    setLocalTheme(next);
    applyThemeToDocument(next);
  };

  const Icon = THEME_ICONS[normalizeTheme(theme)] || Sun;
  const label = `${normalizeTheme(theme)} mode`;

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={cn(
        'inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-muted transition-colors hover:text-ink hover:border-ink/25',
        !inline && 'fixed top-4 right-4 z-50 shadow-panel'
      )}
      aria-label={`Switch theme (${label})`}
      title={`Theme: ${label}. Click to change.`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="hidden sm:inline capitalize">{label}</span>
    </button>
  );
};

export default AuthThemeToggle;
