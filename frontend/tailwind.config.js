/** @type {import('tailwindcss').Config} */
export default {
  // Use 'selector' instead of 'class' (standard for v3.4+) [1, 2]
  darkMode: 'selector', 
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}