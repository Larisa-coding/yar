import { defineConfig, type Connect, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import { handlePhoneHttp } from "./server/http.mjs"

const phoneAuth = (): Plugin => {
  const attach = (middlewares: Connect.Server) => {
    middlewares.use("/api/phone", (req, res, next) => {
      void handlePhoneHttp(req, res).catch(next)
    })
  }
  return {
    name: "phone-auth",
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    }
  }
}

export default defineConfig({
  plugins: [react(), phoneAuth()],
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 }
})
