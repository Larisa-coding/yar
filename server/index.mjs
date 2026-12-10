import { createServer } from "node:http"
import { handlePhoneHttp } from "./http.mjs"

const port = Number(process.env.PORT ?? 8787)
const server = createServer((req, res) => {
  const path = (req.url ?? "").split("?")[0]
  if (path === "/api/phone/request" || path === "/api/phone/verify") {
    void handlePhoneHttp(req, res)
    return
  }
  res.writeHead(404, { "content-type": "application/json; charset=utf-8" })
  res.end(JSON.stringify({ ok: false, message: "Здесь только вход по телефону." }))
})

server.listen(port, "127.0.0.1")
