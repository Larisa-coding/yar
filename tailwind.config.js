/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        milk: "#f3eee6",
        snow: "#E4EEF3",
        spruce: "#3E6B58",
        pine: "#2F5344",
        sage: "#B7CBBC",
        mist: "#e6dfd3",
        beige: "#e6dfd3",
        gold: "#c6a27a",
        ink: "#141311",
        clay: "#8C4A3A",
        acid: "#d6ff3c",
        signal: "#ff3b1a",
        muted: "#948d82",
        line: "#3c3832"
      },
      fontFamily: {
        sans: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Unbounded", "Manrope", "sans-serif"],
        editorial: ["Literata", "Georgia", "serif"]
      },
      boxShadow: {
        soft: "0 12px 32px rgba(36, 49, 44, 0.07)",
        glow: "0 0 28px rgba(62, 107, 88, 0.35)"
      },
      keyframes: {
        fall: {
          "0%": { transform: "translate3d(0, -12vh, 0)", opacity: "0" },
          "12%": { opacity: "0.75" },
          "100%": { transform: "translate3d(12px, 105vh, 0)", opacity: "0.15" }
        },
        twinkle: {
          "0%, 100%": { opacity: "0.35", transform: "scale(0.85)" },
          "50%": { opacity: "1", transform: "scale(1)" }
        }
      },
      animation: {
        fall: "fall linear infinite",
        twinkle: "twinkle 2.4s ease-in-out infinite"
      }
    }
  },
  plugins: []
}
