/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Lato', 'system-ui', 'sans-serif'] },
      colors: {
        forest: { DEFAULT: '#1c3d33', 700: '#21483c', 600: '#2a5a4b', 500: '#2f6b57' },
        mint: { 50: '#f3f6f4', 100: '#e3efe7', 200: '#cfe3d6' },
        ink: { DEFAULT: '#1b2a25', soft: '#4f5f59', muted: '#7a8783' },
        line: '#dfe6e2',
        amber: { soft: '#f8ecd6', ink: '#8a5a12' },
        rose: { soft: '#f8e1df', ink: '#9b2c22' },
      },
      borderRadius: { card: '14px' },
    },
  },
  plugins: [],
};
