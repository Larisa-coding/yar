/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        milk: "#07110d",
        snow: "#102019",
        spruce: "#c6a56a",
        pine: "#e7d3a8",
        sage: "#1e3329",
        mist: "#173026",
        beige: "#13261e",
        gold: "#e7d3a8",
        ink: "#f4efe6",
        clay: "#e08b84",
        acid: "#1a2e24",
        signal: "#e7d3a8",
        muted: "#a3b0a6",
        line: "#f4efe6"
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "sans-serif"],
        display: ["Manrope", "system-ui", "sans-serif"],
        editorial: ["Manrope", "system-ui", "sans-serif"]
      },
      boxShadow: {
        soft: "0 18px 40px rgba(0, 0, 0, 0.28)"
      }
    }
  },
  plugins: []
}
