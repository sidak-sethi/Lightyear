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
          black: '#080808',
          panel: '#111111',
          border: '#1f1f1f',
          up: '#22c55e',
          down: '#ef4444',
        }
      },
    },
  },
  plugins: [],
}