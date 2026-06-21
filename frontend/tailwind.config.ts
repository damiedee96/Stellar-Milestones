import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#e0e9ff',
          500: '#4f6ef7',
          600: '#3b5bdb',
          700: '#2f4ac2',
          900: '#1a2e8f',
        },
        stellar: {
          blue: '#0a1628',
          purple: '#7b2ff7',
        },
      },
    },
  },
  plugins: [],
};

export default config;
