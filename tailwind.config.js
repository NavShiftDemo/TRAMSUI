/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'Noto Sans Devanagari', 'system-ui', '-apple-system', 'sans-serif'],
        serifAccent: ['Instrument Serif', 'serif'],
      },
      colors: {
        canvas: 'rgb(var(--trams-bg) / <alpha-value>)',
        surface: 'rgb(var(--trams-surface) / <alpha-value>)',
        elevated: 'rgb(var(--trams-elevated) / <alpha-value>)',
        subtle: 'rgb(var(--trams-subtle) / <alpha-value>)',
        sidebar: 'rgb(var(--trams-sidebar) / <alpha-value>)',
        charcoal: 'rgb(var(--trams-charcoal) / <alpha-value>)',
        obsidian: 'rgb(var(--trams-obsidian) / <alpha-value>)',
        ink: 'rgb(var(--trams-text) / <alpha-value>)',
        secondary: 'rgb(var(--trams-text-secondary) / <alpha-value>)',
        muted: 'rgb(var(--trams-text-muted) / <alpha-value>)',
        line: 'rgb(var(--trams-border) / <alpha-value>)',
        'line-strong': 'rgb(var(--trams-border-strong) / <alpha-value>)',
        'input-bg': 'rgb(var(--trams-input-bg) / <alpha-value>)',
        'input-border': 'rgb(var(--trams-input-border) / <alpha-value>)',
        accent: 'rgb(var(--trams-accent) / <alpha-value>)',
        'accent-hover': 'rgb(var(--trams-accent-hover) / <alpha-value>)',
        'accent-ink': 'rgb(var(--trams-accent-ink) / <alpha-value>)',
        'accent-text': 'rgb(var(--trams-accent-text) / <alpha-value>)',
        'accent-soft': 'rgb(var(--trams-accent-soft) / <alpha-value>)',
        'accent-border': 'rgb(var(--trams-accent-border) / <alpha-value>)',
        success: 'rgb(var(--trams-success) / <alpha-value>)',
        info: 'rgb(var(--trams-info) / <alpha-value>)',
        warning: 'rgb(var(--trams-warning) / <alpha-value>)',
        danger: 'rgb(var(--trams-danger) / <alpha-value>)',
      },
      boxShadow: {
        card: '0 1px 2px rgba(13, 13, 11, 0.05), 0 1px 3px rgba(13, 13, 11, 0.03)',
        'card-hover': '0 6px 16px rgba(13, 13, 11, 0.08)',
      },
    },
  },
  plugins: [],
};
