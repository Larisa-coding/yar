import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource/onest/cyrillic-400.css"
import "@fontsource/onest/cyrillic-500.css"
import "@fontsource/onest/cyrillic-600.css"
import "@fontsource/onest/latin-400.css"
import "@fontsource/onest/latin-500.css"
import "@fontsource/onest/latin-600.css"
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
