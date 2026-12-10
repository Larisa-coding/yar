import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource/manrope/400.css"
import "@fontsource/manrope/600.css"
import "@fontsource/manrope/700.css"
import "@fontsource/unbounded/500.css"
import "@fontsource/unbounded/700.css"
import "@fontsource/literata/400.css"
import "@fontsource/literata/600.css"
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
