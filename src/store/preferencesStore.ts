import { create } from 'zustand';
import { AppLanguage, AppTheme, VoiceLanguage } from '../types';
import {
  LANGUAGE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  VOICE_LANG_STORAGE_KEY,
} from '../constants';

const VALID_LANGUAGES: AppLanguage[] = ['en', 'ta', 'hi'];
const VALID_THEMES: AppTheme[] = [
  'light',
  'corporate-slate',
  'ocean-teal',
  'warm-amber',
  'royal-violet',
  'dark',
  'midnight-indigo',
  'dark-obsidian',
];
const DARK_THEMES = new Set<AppTheme>(['dark', 'midnight-indigo', 'dark-obsidian']);
const VALID_VOICE_LANGS: VoiceLanguage[] = ['auto', 'en-IN', 'ta-IN', 'hi-IN'];

export function isDarkTheme(theme: AppTheme): boolean {
  return DARK_THEMES.has(theme);
}

function readInitialLanguage(): AppLanguage {
  const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY) as AppLanguage | null;
  return saved && VALID_LANGUAGES.includes(saved) ? saved : 'en';
}

function readInitialTheme(): AppTheme {
  const saved = localStorage.getItem(THEME_STORAGE_KEY) as AppTheme | null;
  return saved && VALID_THEMES.includes(saved) ? saved : 'light';
}

function readInitialVoiceLang(): VoiceLanguage {
  const saved = localStorage.getItem(VOICE_LANG_STORAGE_KEY) as VoiceLanguage | null;
  return saved && VALID_VOICE_LANGS.includes(saved) ? saved : 'auto';
}

export function applyDomPreferences(language: AppLanguage, theme: AppTheme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', isDarkTheme(theme));
    document.documentElement.lang = language;
  }
}

interface PreferencesState {
  language: AppLanguage;
  theme: AppTheme;
  voiceLang: VoiceLanguage;
  setLanguage: (language: AppLanguage) => void;
  setTheme: (theme: AppTheme) => void;
  setVoiceLang: (voiceLang: VoiceLanguage) => void;
  resolvedSpeechLang: () => string;
}

const initialLanguage = readInitialLanguage();
const initialTheme = readInitialTheme();
applyDomPreferences(initialLanguage, initialTheme);

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  language: initialLanguage,
  theme: initialTheme,
  voiceLang: readInitialVoiceLang(),

  setLanguage: (language) => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    applyDomPreferences(language, get().theme);
    set({ language });
  },

  setTheme: (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    applyDomPreferences(get().language, theme);
    set({ theme });
  },

  setVoiceLang: (voiceLang) => {
    localStorage.setItem(VOICE_LANG_STORAGE_KEY, voiceLang);
    set({ voiceLang });
  },

  resolvedSpeechLang: () => {
    const { voiceLang, language } = get();
    if (voiceLang !== 'auto') return voiceLang;
    if (language === 'ta') return 'ta-IN';
    if (language === 'hi') return 'hi-IN';
    return 'en-IN';
  },
}));
