import { createPgStore } from "./otp-store.mjs"
import { createPhoneService } from "./phone-auth.mjs"
import { createSessionIssuer } from "./session.mjs"
import { readSmsProvider } from "./sms-provider.mjs"

const redact = (value) => String(value).replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://[скрыто]")

const databaseUrl = process.env.LAYERO_DATABASE_URL?.trim() ?? ""
const store = databaseUrl ? createPgStore(databaseUrl) : null
const sms = readSmsProvider(process.env)
const issuer = createSessionIssuer({
  url: process.env.LAYERO_DATA_URL?.trim() || "https://data.layero.ru/yarbase",
  secret: process.env.LAYERO_DATA_SECRET ?? "",
  query: store ? (text, params) => store.query(text, params) : null
})
const service = createPhoneService({ store, sms, issuer })

const readJson = (req) =>
  new Promise((resolve) => {
    const chunks = []
    req.on("data", (chunk) => chunks.push(chunk))
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8")
      if (!raw) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch {
        resolve(null)
      }
    })
    req.on("error", () => resolve(null))
  })

const publicBody = (body) => {
  const payload = { ok: Boolean(body.ok), message: body.message }
  if (body.session?.access_token && body.session?.refresh_token) {
    payload.session = { access_token: body.session.access_token, refresh_token: body.session.refresh_token }
  }
  return payload
}

export const handlePhoneHttp = async (req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405, { "content-type": "application/json; charset=utf-8" })
    res.end(JSON.stringify({ ok: false, message: "Нужен POST." }))
    return
  }
  const input = await readJson(req)
  if (!input) {
    res.writeHead(400, { "content-type": "application/json; charset=utf-8" })
    res.end(JSON.stringify({ ok: false, message: "Запрос не разобран. Код не создан." }))
    return
  }
  const path = (req.url ?? "").split("?")[0]
  try {
    const result = path.endsWith("/verify")
      ? await service.verifyCode(input.phone, input.code)
      : await service.requestCode(input.phone)
    res.writeHead(result.status, { "content-type": "application/json; charset=utf-8" })
    res.end(JSON.stringify(publicBody(result.body)))
  } catch (error) {
    console.error(redact(error instanceof Error ? error.message : "phone auth"))
    res.writeHead(500, { "content-type": "application/json; charset=utf-8" })
    res.end(JSON.stringify({ ok: false, message: "Не получилось проверить вход. Код в ответ не кладём." }))
  }
}
