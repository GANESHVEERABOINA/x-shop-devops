/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#FFFFFF',
          surface: '#F5F5F3',
          stone: '#DDDCD7',
          navy: '#14243D',
          'navy-hover': '#0F1C30',
          ink: '#262626',
          muted: '#666666',
          border: '#E5E5E5',
          'border-strong': '#D1D1CE',
          danger: '#991B1B',
          success: '#166534',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'Cambria', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      maxWidth: {
        store: '1440px',
      },
    },
  },
  plugins: [],
};
