/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        milk: "#071e24",
        snow: "#0d1c19",
        spruce: "#b7c9b0",
        pine: "#d7e4cf",
        sage: "#1a2c28",
        mist: "#13221f",
        beige: "#10201c",
        gold: "#d7e4cf",
        ink: "#e7efe4",
        clay: "#d98984",
        acid: "#16302a",
        signal: "#d7e4cf",
        muted: "#8ea398",
        line: "#e7efe4"
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "sans-serif"],
        display: ["Cormorant Garamond", "Georgia", "serif"],
        editorial: ["Cormorant Garamond", "Georgia", "serif"]
      },
      boxShadow: {
        soft: "0 16px 36px rgba(0, 0, 0, 0.32)"
      }
    }
  },
  plugins: []
}
