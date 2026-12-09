/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        milk: "#F6F3EE",
        snow: "#E4EEF3",
        spruce: "#3E6B58",
        pine: "#2F5344",
        sage: "#B7CBBC",
        mist: "#F3F7F4",
        beige: "#E8D9C6",
        gold: "#C4A15A",
        ink: "#24312C",
        clay: "#8C4A3A"
      },
      fontFamily: {
        sans: ["Nunito", "ui-sans-serif", "system-ui", "sans-serif"]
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
