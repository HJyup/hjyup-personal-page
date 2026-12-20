import { fontFamily } from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // The page colour, which switches with the system theme (globals.css).
        // Stored as RGB channels so opacity modifiers like `bg-page/85` work.
        page: 'rgb(var(--page) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['var(--font-pp-mori)', ...fontFamily.sans],
      },
    },
  },
  plugins: [],
};
