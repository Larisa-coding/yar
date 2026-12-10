/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        milk: "#f4f6f8",
        snow: "#e6ebf2",
        spruce: "#2f5fe0",
        pine: "#141820",
        sage: "#e6eefc",
        mist: "#eef2f6",
        beige: "#eef2f6",
        gold: "#efe4c4",
        ink: "#141820",
        clay: "#9d342c",
        acid: "#e6eefc",
        signal: "#2f5fe0",
        muted: "#5c6675",
        line: "#141820"
      },
      fontFamily: {
        sans: ["Onest", "system-ui", "sans-serif"],
        display: ["Onest", "system-ui", "sans-serif"],
        editorial: ["Onest", "system-ui", "sans-serif"]
      },
      boxShadow: {
        soft: "0 12px 32px rgba(20, 24, 32, 0.06)"
      }
    }
  },
  plugins: []
}
