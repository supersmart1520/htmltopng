/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0D1117",
        panel: "#161B22",
        edge: "#30363D",
        accent: "#FF6B35",
        muted: "#8B949E",
      },
    },
  },
  plugins: [],
};
