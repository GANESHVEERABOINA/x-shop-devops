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
          surface: '#F1EDE5',
          stone: '#DED6CB',
          navy: '#111827',
          'navy-hover': '#303744',
          ink: '#111827',
          muted: '#5B6472',
          border: '#DED6CB',
          'border-strong': '#D1D1CE',
          danger: '#991B1B',
          success: '#166534',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'serif'],
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      maxWidth: {
        store: '1440px',
      },
    },
  },
  plugins: [],
};
