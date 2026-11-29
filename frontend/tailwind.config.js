/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'brand-white': '#FFFFFF',
        'brand-purple': '#43054E',
        'brand-purple-hover': '#5A0B68',
        'brand-surface': '#F8F5F9',
      },
    },
  },
  plugins: [],
};
