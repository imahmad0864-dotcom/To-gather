/**
 * Design tokens — UI_UX.md §1 is the source of truth.
 *
 * Hex values live ONLY in `src/styles/tokens.css` (CSS custom properties).
 * Tailwind maps the same tokens to utility names so features never hardcode
 * colors, e.g. `bg-surface`, `border-line`, `text-muted`, `text-bullish`.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // App background — UI_UX.md §1 (obsidian)
        app: 'var(--tg-bg)',
        // Cards / surfaces — UI_UX.md §1
        surface: 'var(--tg-surface)',
        // 1px borders — UI_UX.md §1
        line: 'var(--tg-border)',
        // Subtle radial glow behind the portfolio value card — UI_UX.md §1
        glow: 'var(--tg-glow)',
        // Bullish / positive accent — intentionally NOT green
        bullish: 'var(--tg-bullish)',
        // Bearish / negative accent — intentionally NOT red
        bearish: 'var(--tg-bearish)',
        // Primary text / tabular numbers
        ink: 'var(--tg-text)',
        // Muted labels
        muted: 'var(--tg-muted)',
        // Derived overlay scrim (token-mixed, no new literal color)
        overlay: 'var(--tg-overlay)',
        // Derived row hover wash (token-mixed, no new literal color)
        rowhover: 'var(--tg-row-hover)',
      },
      borderColor: {
        DEFAULT: 'var(--tg-border)',
      },
      borderWidth: {
        DEFAULT: '1px',
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'Liberation Mono',
          'monospace',
        ],
      },
      boxShadow: {
        card: '0 1px 2px 0 var(--tg-overlay)',
      },
      keyframes: {
        'tg-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
      },
      animation: {
        'tg-pulse': 'tg-pulse 1.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
