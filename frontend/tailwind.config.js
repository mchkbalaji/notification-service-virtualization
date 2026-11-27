/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        indus: {
          burgundy: '#85142a',
          burgundyDark: '#670f21',
          burgundyDeep: '#500a18',
          burgundyLight: '#a31934',
          crimson: '#98272a',
          gold: '#cfa052',
          goldDark: '#b5863c',
          goldLight: '#f4e3be',
          goldAccent: '#e5c158',
          navy: '#0f172a',
          slate: '#1e293b',
          surface: '#fcfbfc',
          cream: '#fbf8f5',
          border: '#eddfe2',
        }
      }
    },
  },
  plugins: [],
}
