/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1c242a",
        mist: "#f7f5f0",
        ember: "#f18a52",
        lagoon: "#14807e",
        pine: "#1c3039",
      },
      boxShadow: {
        panel: "0 24px 60px rgba(17, 24, 39, 0.12)",
      },
    },
  },
  plugins: [],
};
