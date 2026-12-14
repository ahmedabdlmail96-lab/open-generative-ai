/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Several studio empty states use these compact card sizes. Keep the
      // utilities explicit so the image boxes reserve their intended space
      // before remote thumbnails finish loading.
      width: {
        18: "4.5rem",
      },
      height: {
        18: "4.5rem",
        22: "5.5rem",
      },
      fontFamily: {
        sans: ["TBJ Cinea Sans", "Plus Jakarta Sans", "Inter", "var(--font-inter)", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
      colors: {
        'app-bg': '#022420',
        'panel-bg': '#03403A',
        'card-bg': '#0A4B45',
        primary: '#04BF9D',
        secondary: '#A8C4BE',
        muted: '#6B8A84',
      },
    },
  },
  plugins: [],
}
