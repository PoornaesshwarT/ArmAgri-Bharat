/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        agri: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        earth: {
          50: '#fbf9f5',
          100: '#f6f1e8',
          200: '#ebdccf',
          300: '#dbc0ad',
          400: '#c59f87',
          500: '#b28167',
          600: '#9b6c53',
          700: '#7c5442',
          800: '#674639',
          900: '#543b31',
        }
      },
      fontFamily: {
        tamil: ['"Noto Sans Tamil"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

