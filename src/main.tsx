import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource/manrope/cyrillic-400.css"
import "@fontsource/manrope/cyrillic-500.css"
import "@fontsource/manrope/cyrillic-600.css"
import "@fontsource/manrope/latin-400.css"
import "@fontsource/manrope/latin-500.css"
import "@fontsource/manrope/latin-600.css"
import "@fontsource/cormorant-garamond/cyrillic-500.css"
import "@fontsource/cormorant-garamond/cyrillic-600.css"
import "@fontsource/cormorant-garamond/latin-500.css"
import "@fontsource/cormorant-garamond/latin-600.css"
import { App } from "./App"
import "./index.css"

const root = document.getElementById("root")
if (!root) throw new Error("Не найден корневой элемент страницы")

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
)

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      console.error(error)
    })
  })
}
