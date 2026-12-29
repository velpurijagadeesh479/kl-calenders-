/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        klu: {
          red: '#A41E22',
          dark: '#7A1619',
          slate: '#1E293B',
          gold: '#C99700'
        }
      }
    }
  },
  plugins: []
};
