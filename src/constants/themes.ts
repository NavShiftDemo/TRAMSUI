import { AppTheme } from '@/types';

export interface ThemeDefinition {
  id: AppTheme;
  label: string;
  group: 'saas' | 'classic';
  mode: 'light' | 'dark';
  /** Primary action swatch hex for UI previews */
  swatch: string;
  /** Secondary or sidebar highlight swatch hex */
  secondarySwatch: string;
  /** Sidebar background swatch hex */
  sidebarSwatch: string;
  /** Sidebar elevated surface hex */
  sidebarSurfaceSwatch: string;
  /** Main workspace canvas hex */
  workspaceSwatch: string;
  /** Card surface hex */
  surfaceSwatch: string;
  /** Subtle border hex */
  borderSwatch: string;
  hasGlassSidebar?: boolean;
  isDefault?: boolean;
}

export const DEFAULT_THEME: AppTheme = 'glass-curve';

export const SAAS_THEMES: ThemeDefinition[] = [
  {
    id: 'corporate-blue',
    label: 'Copper Bronze',
    group: 'saas',
    mode: 'light',
    swatch: '#C2410C',
    secondarySwatch: '#FB923C',
    sidebarSwatch: '#331B12',
    sidebarSurfaceSwatch: '#47261A',
    workspaceSwatch: '#FDF6F0',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#EEDCC9',
  },
  {
    id: 'glass-curve',
    label: 'Ocean Cyan',
    group: 'saas',
    mode: 'light',
    swatch: '#0891B2',
    secondarySwatch: '#22D3EE',
    sidebarSwatch: '#0B2E3E',
    sidebarSurfaceSwatch: '#124156',
    workspaceSwatch: '#EEF8FA',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#D4E8EF',
    hasGlassSidebar: true,
    isDefault: true,
  },
  {
    id: 'aurora-indigo',
    label: 'Royal Violet',
    group: 'saas',
    mode: 'light',
    swatch: '#9333EA',
    secondarySwatch: '#C084FC',
    sidebarSwatch: '#2E1049',
    sidebarSurfaceSwatch: '#3E1861',
    workspaceSwatch: '#F6F1FC',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#E4D6F5',
  },
  {
    id: 'industrial-lime',
    label: 'Carbon Lime',
    group: 'saas',
    mode: 'light',
    swatch: '#C4F000',
    secondarySwatch: '#4D5E00',
    sidebarSwatch: '#151513',
    sidebarSurfaceSwatch: '#23231F',
    workspaceSwatch: '#F6F5EE',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#E2DFCF',
  },
  {
    id: 'forest-green',
    label: 'Emerald Harvest',
    group: 'saas',
    mode: 'light',
    swatch: '#15803D',
    secondarySwatch: '#4ADE80',
    sidebarSwatch: '#0D3B26',
    sidebarSurfaceSwatch: '#155035',
    workspaceSwatch: '#EDF8F1',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#CDE6D5',
  },
  {
    id: 'minimal-slate',
    label: 'Obsidian Gold',
    group: 'saas',
    mode: 'dark',
    swatch: '#F59E0B',
    secondarySwatch: '#FBBF24',
    sidebarSwatch: '#111114',
    sidebarSurfaceSwatch: '#1B1B20',
    workspaceSwatch: '#111114',
    surfaceSwatch: '#1B1B20',
    borderSwatch: '#2D2D35',
  },
  {
    id: 'midnight-teal',
    label: 'Midnight Teal',
    group: 'saas',
    mode: 'dark',
    swatch: '#14B8A6',
    secondarySwatch: '#2DD4BF',
    sidebarSwatch: '#0B1524',
    sidebarSurfaceSwatch: '#132036',
    workspaceSwatch: '#0B1524',
    surfaceSwatch: '#132036',
    borderSwatch: '#243B5C',
  },
];

export const CLASSIC_THEMES: ThemeDefinition[] = [
  {
    id: 'light',
    label: 'Corporate Light',
    group: 'classic',
    mode: 'light',
    swatch: '#3478F6',
    secondarySwatch: '#43D9F5',
    sidebarSwatch: '#101D35',
    sidebarSurfaceSwatch: '#1A2B47',
    workspaceSwatch: '#F4F6F9',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#E1E6ED',
    hasGlassSidebar: true,
  },
  {
    id: 'dark',
    label: 'Corporate Dark Navy',
    group: 'classic',
    mode: 'dark',
    swatch: '#3478F6',
    secondarySwatch: '#43D9F5',
    sidebarSwatch: '#101D35',
    sidebarSurfaceSwatch: '#1A2B47',
    workspaceSwatch: '#0B1524',
    surfaceSwatch: '#132036',
    borderSwatch: '#243B5C',
    hasGlassSidebar: true,
  },
];

export const ALL_THEMES: ThemeDefinition[] = [...SAAS_THEMES, ...CLASSIC_THEMES];

export const VALID_THEMES = new Set<AppTheme>([
  'corporate-blue',
  'glass-curve',
  'aurora-indigo',
  'industrial-lime',
  'forest-green',
  'minimal-slate',
  'midnight-teal',
  'light',
  'corporate-slate',
  'ocean-teal',
  'warm-amber',
  'royal-violet',
  'dark',
  'midnight-indigo',
  'dark-obsidian',
]);

export const DARK_THEMES = new Set<AppTheme>([
  'midnight-teal',
  'minimal-slate',
  'dark',
  'midnight-indigo',
  'dark-obsidian',
]);

export function resolveThemeDefinition(theme: AppTheme): ThemeDefinition {
  const direct = ALL_THEMES.find((item) => item.id === theme);
  if (direct) return direct;
  if (DARK_THEMES.has(theme)) return CLASSIC_THEMES[1];
  if (VALID_THEMES.has(theme)) return CLASSIC_THEMES[0];
  return SAAS_THEMES.find((item) => item.id === DEFAULT_THEME) ?? SAAS_THEMES[0];
}
