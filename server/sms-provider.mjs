const refused = "SMS не отправляются. В проекте нет ключа бизнес-кабинета. Вход по почте работает."
const personal = "Имя отправителя должно быть из бизнес-кабинета, не личный номер. SMS не отправлены."
const cabinet = "Кабинет SMS не принял сообщение. Код не отправлен."

const trimmed = (value) => (typeof value === "string" ? value.trim() : "")

export const looksLikePersonalMobile = (value) => {
  const digits = trimmed(value).replace(/\D/g, "")
  return /^[78]?9\d{9}$/.test(digits)
}

const off = (message = refused) => ({
  configured: false,
  refusal: message,
  send: async () => ({ ok: false, message })
})

const readJson = async (response) => response.json().catch(() => null)

export const readSmsProvider = (env, fetchImpl = globalThis.fetch) => {
  const name = trimmed(env.SMS_PROVIDER).toLowerCase()
  if (name === "smsru") return smsRu(env, fetchImpl)
  if (name === "smsc") return smsc(env, fetchImpl)
  if (name === "smsaero") return smsAero(env, fetchImpl)
  if (name === "mts") return mtsExolve(env, fetchImpl)
  return off()
}

const smsRu = (env, fetchImpl) => {
  const apiId = trimmed(env.SMS_RU_API_ID)
  const from = trimmed(env.SMS_RU_FROM)
  if (!apiId) return off()
  if (from && looksLikePersonalMobile(from)) return off(personal)
  return {
    configured: true,
    refusal: refused,
    async send(phone, text) {
      const digits = phone.replace(/\D/g, "")
      const url = new URL("https://sms.ru/sms/send")
      url.searchParams.set("api_id", apiId)
      url.searchParams.set("to", digits)
      url.searchParams.set("msg", text)
      url.searchParams.set("json", "1")
      if (from) url.searchParams.set("from", from)
      try {
        const response = await fetchImpl(url)
        const body = await readJson(response)
        const row = body?.sms?.[digits]
        if (response.ok && body?.status === "OK" && row?.status === "OK") return { ok: true, message: "" }
        return { ok: false, message: cabinet }
      } catch {
        return { ok: false, message: cabinet }
      }
    }
  }
}

const smsc = (env, fetchImpl) => {
  const login = trimmed(env.SMSC_LOGIN)
  const password = trimmed(env.SMSC_PASSWORD)
  const sender = trimmed(env.SMSC_SENDER)
  if (!login || !password) return off()
  if (sender && looksLikePersonalMobile(sender)) return off(personal)
  return {
    configured: true,
    refusal: refused,
    async send(phone, text) {
      const url = new URL("https://smsc.ru/sys/send.php")
      url.searchParams.set("login", login)
      url.searchParams.set("psw", password)
      url.searchParams.set("phones", phone.replace(/\D/g, ""))
      url.searchParams.set("mes", text)
      url.searchParams.set("fmt", "3")
      url.searchParams.set("charset", "utf-8")
      if (sender) url.searchParams.set("sender", sender)
      try {
        const response = await fetchImpl(url)
        const body = await readJson(response)
        if (response.ok && body && !body.error && !body.error_code) return { ok: true, message: "" }
        return { ok: false, message: cabinet }
      } catch {
        return { ok: false, message: cabinet }
      }
    }
  }
}

const smsAero = (env, fetchImpl) => {
  const email = trimmed(env.SMSAERO_EMAIL)
  const apiKey = trimmed(env.SMSAERO_API_KEY)
  const sign = trimmed(env.SMSAERO_SIGN)
  if (!email || !apiKey || !sign) return off()
  if (looksLikePersonalMobile(sign)) return off(personal)
  return {
    configured: true,
    refusal: refused,
    async send(phone, text) {
      try {
        const response = await fetchImpl("https://gate.smsaero.ru/v2/sms/send", {
          method: "POST",
          headers: {
            authorization: `Basic ${Buffer.from(`${email}:${apiKey}`).toString("base64")}`,
            "content-type": "application/json"
          },
          body: JSON.stringify({ number: phone.replace(/\D/g, ""), text, sign })
        })
        const body = await readJson(response)
        if (response.ok && body?.success !== false) return { ok: true, message: "" }
        return { ok: false, message: cabinet }
      } catch {
        return { ok: false, message: cabinet }
      }
    }
  }
}

const mtsExolve = (env, fetchImpl) => {
  const token = trimmed(env.MTS_EXOLVE_TOKEN)
  const sender = trimmed(env.MTS_EXOLVE_SENDER)
  if (!token || !sender) return off()
  if (looksLikePersonalMobile(sender)) return off(personal)
  return {
    configured: true,
    refusal: refused,
    async send(phone, text) {
      try {
        const response = await fetchImpl("https://api.exolve.ru/messaging/v1/SendSMS", {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({ number: sender, destination: phone.replace(/\D/g, ""), text })
        })
        if (response.ok) return { ok: true, message: "" }
        return { ok: false, message: cabinet }
      } catch {
        return { ok: false, message: cabinet }
      }
    }
  }
}
