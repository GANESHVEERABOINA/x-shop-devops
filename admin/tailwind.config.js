/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        navy: {
          DEFAULT: '#14243D',
          hover: '#0F1C30',
        },
        accent: '#2563EB',
        semantic: {
          success: '#15803D',
          warning: '#B45309',
          error: '#B91C1C',
        },
      },
    },
  },
  plugins: [],
};
