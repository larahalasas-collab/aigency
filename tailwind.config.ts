import type { Config } from 'tailwindcss';

/** Factory design-system bundle — Tailwind wired to the CSS-var brand tokens. */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        primary: { DEFAULT: 'var(--primary)', foreground: 'var(--primary-foreground)' },
        muted: 'var(--muted)',
        border: 'var(--border)',
      },
      borderRadius: { DEFAULT: 'var(--radius)' },
    },
  },
  plugins: [],
};

export default config;
