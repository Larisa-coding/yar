/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        milk: "#faf8ed",
        snow: "#e3e3d2",
        spruce: "#889e6a",
        pine: "#4e5b3f",
        sage: "#c3dca9",
        mist: "#e3e3d2",
        beige: "#e3e3d2",
        gold: "#ff783e",
        ink: "#4e5b3f",
        clay: "#ea5617",
        acid: "#c3dca9",
        signal: "#ff783e",
        muted: "#6d6d4c",
        line: "#4c4b16"
      },
      fontFamily: {
        sans: ["Ubuntu", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Cormorant Garamond", "Georgia", "serif"],
        editorial: ["Cormorant Garamond", "Georgia", "serif"]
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
        },
        sway: {
          "0%": { transform: "rotate(-0.8deg)" },
          "100%": { transform: "rotate(0.8deg)" }
        },
        drift: {
          "0%, 100%": { transform: "translateX(0)" },
          "50%": { transform: "translateX(28px)" }
        },
        breathe: {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "0.8", transform: "scale(1.08)" }
        },
        driftFar: {
          "0%, 100%": { transform: "translateX(0)" },
          "50%": { transform: "translateX(14px)" }
        },
        shaft: {
          "0%, 100%": { opacity: "0.28" },
          "50%": { opacity: "0.55" }
        },
        grain: {
          "0%": { backgroundPosition: "0 0" },
          "100%": { backgroundPosition: "120px 70px" }
        }
      },
      animation: {
        fall: "fall linear infinite",
        twinkle: "twinkle 2.4s ease-in-out infinite",
        sway: "sway 7s ease-in-out infinite alternate",
        drift: "drift 22s ease-in-out infinite",
        breathe: "breathe 16s ease-in-out infinite",
        "drift-far": "driftFar 36s ease-in-out infinite",
        shaft: "shaft 11s ease-in-out infinite",
        grain: "grain 18s linear infinite"
      }
    }
  },
  plugins: []
}
