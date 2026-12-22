import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#0F6B3E',
        'on-primary': '#FFFFFF',
        'primary-dark': '#0A4A2B',
        'on-primary-dark': '#FFFFFF',
        'primary-container': '#C2FFD2',
        'on-primary-container': '#00210F',
        accent: '#F5B301',
        'on-accent': '#10201A',
        'accent-container': '#FFEFD7',
        'on-accent-container': '#271900',
        background: '#F6F7F4',
        'on-background': '#10201A',
        surface: '#FFFFFF',
        'on-surface': '#10201A',
        'surface-variant': '#E9F4E8',
        'on-surface-variant': '#3A4A43',
        muted: '#566860',
        outline: '#83958C',
        'outline-variant': '#DBE5DA',
        success: '#1E9E5A',
        'on-success': '#10201A',
        'success-container': '#C3FFD0',
        'on-success-container': '#00210E',
        warning: '#E67E22',
        'on-warning': '#10201A',
        'warning-container': '#FFEDE4',
        'on-warning-container': '#301400',
        danger: '#C63333',
        'on-danger': '#FFFFFF',
        'danger-container': '#FFEDEB',
        'on-danger-container': '#410005',
      },
      borderRadius: {
        xs: '2px',
        sm: '4px',
        DEFAULT: '4px',
        md: '6px',
        lg: '6px',
      },
      fontFamily: {
        display: ['var(--font-unbounded)', 'sans-serif'],
        headline: ['var(--font-unbounded)', 'sans-serif'],
        metric: ['var(--font-unbounded)', 'sans-serif'],
        sans: ['var(--font-plus-jakarta)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
