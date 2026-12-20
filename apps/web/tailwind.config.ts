import type { Config } from 'tailwindcss';

const rgb = (token: string) => `rgb(var(${token}) / <alpha-value>)`;

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        void: rgb('--bg-rgb'),
        deep: rgb('--deep-rgb'),
        surface: rgb('--surface-rgb'),
        raised: rgb('--raised-rgb'),
        hairline: rgb('--border-rgb'),
        ivory: rgb('--text-rgb'),
        muted: rgb('--muted-rgb'),
        subtle: rgb('--subtle-rgb'),
        brass: {
          DEFAULT: rgb('--accent-rgb'),
          strong: rgb('--accent-strong-rgb'),
          contrast: rgb('--accent-contrast-rgb'),
        },
        amber: {
          DEFAULT: rgb('--accent-rgb'),
          dark: rgb('--accent-strong-rgb'),
          contrast: rgb('--accent-contrast-rgb'),
        },
        sacred: {
          DEFAULT: rgb('--sacred-rgb'),
          contrast: rgb('--sacred-contrast-rgb'),
        },
        warn: {
          DEFAULT: rgb('--warn-rgb'),
          contrast: rgb('--warn-contrast-rgb'),
        },
        danger: {
          DEFAULT: rgb('--danger-rgb'),
          contrast: rgb('--danger-contrast-rgb'),
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', '"Instrument Serif"', 'Georgia', 'serif'],
        arabic: ['var(--font-amiri)', 'var(--font-naskh)', '"Amiri"', 'serif'],
        sans: ['var(--font-sans)', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        'sky-radial':
          'radial-gradient(ellipse 120% 70% at 50% -10%, rgb(var(--sky-glow-rgb) / var(--sky-glow-alpha)), transparent 68%)',
        'brass-sheen':
          'linear-gradient(135deg, rgb(var(--accent-rgb) / 0.22), rgb(var(--accent-rgb) / 0.04) 45%, rgb(var(--accent-rgb) / 0.14))',
      },
      boxShadow: {
        instrument:
          '0 1px 0 0 rgb(var(--text-rgb) / 0.06) inset, 0 24px 60px -24px rgba(0, 0, 0, 0.55)',
        dock:
          '0 1px 0 0 rgb(var(--text-rgb) / 0.09) inset, 0 18px 48px -12px rgba(0, 0, 0, 0.65)',
        brass:
          '0 0 0 1px rgb(var(--accent-rgb) / 0.35), 0 8px 32px -12px rgb(var(--accent-rgb) / 0.35)',
      },
      keyframes: {
        'gentle-rise': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'horizon-breathe': {
          '0%, 100%': { opacity: '0.68', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.03)' },
        },
        'bead-ripple': {
          '0%': { transform: 'scale(0.85)', opacity: '0.75' },
          '100%': { transform: 'scale(1.48)', opacity: '0' },
        },
        'eq-bar': {
          '0%, 100%': { transform: 'scaleY(0.28)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
      animation: {
        'gentle-rise': 'gentle-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'horizon-breathe': 'horizon-breathe 6s ease-in-out infinite',
        'bead-ripple': 'bead-ripple 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'eq-bar': 'eq-bar 1.1s ease-in-out infinite',
        'spin-slow': 'spin 60s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
