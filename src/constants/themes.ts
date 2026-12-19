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
    label: 'Corporate Blue',
    group: 'saas',
    mode: 'light',
    swatch: '#3478F6',
    secondarySwatch: '#60A5FA',
    sidebarSwatch: '#16345C',
    sidebarSurfaceSwatch: '#1E4375',
    workspaceSwatch: '#F4F6F9',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#E1E6ED',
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
    label: 'Royal Indigo',
    group: 'saas',
    mode: 'light',
    swatch: '#635BFF',
    secondarySwatch: '#8B5CF6',
    sidebarSwatch: '#25234B',
    sidebarSurfaceSwatch: '#312E62',
    workspaceSwatch: '#F5F5FC',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#E4E5F1',
  },
  {
    id: 'industrial-lime',
    label: 'Carbon Lime',
    group: 'saas',
    mode: 'light',
    swatch: '#C4F000',
    secondarySwatch: '#3F5200',
    sidebarSwatch: '#171C20',
    sidebarSurfaceSwatch: '#242B30',
    workspaceSwatch: '#F4F6F5',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#DCE2DF',
  },
  {
    id: 'forest-green',
    label: 'Forest Green',
    group: 'saas',
    mode: 'light',
    swatch: '#526B50',
    secondarySwatch: '#A8B89A',
    sidebarSwatch: '#233D32',
    sidebarSurfaceSwatch: '#304B3D',
    workspaceSwatch: '#FAF9F5',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#E4E5DC',
  },
  {
    id: 'minimal-slate',
    label: 'Cool Slate',
    group: 'saas',
    mode: 'light',
    swatch: '#64748B',
    secondarySwatch: '#CBD5E1',
    sidebarSwatch: '#334155',
    sidebarSurfaceSwatch: '#3F4C60',
    workspaceSwatch: '#F8FAFC',
    surfaceSwatch: '#FFFFFF',
    borderSwatch: '#E2E8F0',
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
