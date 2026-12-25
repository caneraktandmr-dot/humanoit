// Shared BDO accent theme helpers used by both the shell bootstrap and Settings.
export const BDO_THEME_STORAGE_KEY = 'humanoit.bdo.theme';

export const BDO_THEMES = [
  { id: 'gold', label: 'Obsidyen Altın' },
  { id: 'silver', label: 'Gümüş Gece' },
  { id: 'crimson', label: 'Kızıl Şafak' },
];

export function normalizeBdoTheme(themeId) {
  return BDO_THEMES.some((theme) => theme.id === themeId) ? themeId : 'gold';
}

export function readBdoTheme() {
  try {
    return normalizeBdoTheme(localStorage.getItem(BDO_THEME_STORAGE_KEY));
  } catch {
    return 'gold';
  }
}

export function applyBdoTheme(themeId, persist = true) {
  const valid = normalizeBdoTheme(themeId);
  if (typeof document !== 'undefined') {
    if (valid === 'gold') {
      document.documentElement.removeAttribute('data-bdo-theme');
    } else {
      document.documentElement.setAttribute('data-bdo-theme', valid);
    }
  }
  if (persist) {
    try {
      localStorage.setItem(BDO_THEME_STORAGE_KEY, valid);
    } catch {
      // ignore storage failures
    }
  }
  return valid;
}
