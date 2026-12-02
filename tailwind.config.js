/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#0A5D5D',
          secondary: '#FFB703',
          accent: '#FB8500',
          bg: '#F8F9FA',
        },
      },
    },
  },
  plugins: [],
};
