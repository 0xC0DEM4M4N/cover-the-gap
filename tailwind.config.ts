import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#FF7A59',
          hover: '#E85F3E',
          muted: '#FFD4C8',
        },
        teal: {
          DEFAULT: '#12A0A0',
          dark: '#0B6E6E',
          light: '#E8F5F5',
        },
        success: '#2D9E6E',
        warning: '#F5A623',
        danger: '#d94f4f',
        header: {
          DEFAULT: '#12A0A0',
          dark: '#0B6E6E',
        },
        page: {
          DEFAULT: '#FAF9F7',
          dark: '#0F1612',
        },
        card: {
          DEFAULT: '#FFFFFF',
          dark: '#1A2420',
        },
        primary: {
          DEFAULT: '#2B3E35',
          dark: '#E8EEE9',
        },
        secondary: {
          DEFAULT: '#6B7F76',
          dark: '#8A9A8F',
        },
        muted: {
          DEFAULT: '#8A9A8F',
          dark: '#6B7F76',
        },
        border: {
          DEFAULT: '#E8E3DB',
          dark: '#2A3F35',
        },
        pl: {
          bg: 'var(--pl-bg)',
          surface: 'var(--pl-surface)',
          ink: 'var(--pl-ink)',
          ink2: 'var(--pl-ink2)',
          muted: 'var(--pl-muted)',
          line: 'var(--pl-line)',
          field: 'var(--pl-field)',
          subtle: 'var(--pl-subtle)',
          off: 'var(--pl-off)',
          accent: 'var(--pl-accent)',
          onaccent: 'var(--pl-on-accent)',
          gap: 'var(--pl-gap-ink)',
          gapbg: 'var(--pl-gap-bg)',
          gapedge: 'var(--pl-gap-edge)',
          ok: 'var(--pl-ok-ink)',
          okbg: 'var(--pl-ok-bg)',
        },
      },
      // Planner (v2) colours come from CSS variables so light/dark switch without dark: classes.
      // See the "Planner design tokens" block in app/globals.css.
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '12px',
      },
    },
  },
  plugins: [],
}

export default config
