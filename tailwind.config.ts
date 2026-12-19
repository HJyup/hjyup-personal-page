import { fontFamily } from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-pp-mori)', ...fontFamily.sans],
        pixel: ['var(--font-pixel)', ...fontFamily.sans],
      },
      keyframes: {
        // A blink that starts soon after hover begins: open, shut for a
        // beat, then open again until it repeats.
        'pixel-wink': {
          '0%': { opacity: '1' },
          '15%': { opacity: '0' },
          '30%, 100%': { opacity: '1' },
        },
        // One frame of an 8-frame loop: shown for its eighth, hidden for the
        // rest. Frames are offset with animation-delay to play in turn.
        'pixel-tick': {
          '0%': { opacity: '1' },
          '12.5%, 100%': { opacity: '0' },
        },
      },
      animation: {
        'pixel-wink': 'pixel-wink 1.6s steps(1, end) infinite',
        'pixel-tick': 'pixel-tick 2s steps(1, end) infinite',
      },
    },
  },
  plugins: [],
};
