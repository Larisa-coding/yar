import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto"

const CODE_TTL_MS = 5 * 60 * 1000
const COOLDOWN_MS = 60 * 1000
const MAX_ATTEMPTS = 5

export const normalizeRuMobile = (value) => {
  let digits = String(value ?? "").replace(/\D/g, "")
  if (digits.length === 11 && digits.startsWith("8")) digits = `7${digits.slice(1)}`
  if (digits.length === 10 && digits.startsWith("9")) digits = `7${digits}`
  if (!/^79\d{9}$/.test(digits)) {
    return { ok: false, message: "Нужен мобильный номер +7. Код не запрашивали, SMS не отправлены." }
  }
  return { ok: true, phone: `+${digits}` }
}

const hashCode = (code, salt) => scryptSync(code, salt, 32).toString("hex")

const sameHash = (left, right) => {
  const a = Buffer.from(String(left))
  const b = Buffer.from(String(right))
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

const asTime = (value) => (typeof value === "number" ? value : new Date(value).getTime())

export const createPhoneService = ({
  store,
  sms,
  issuer,
  now = () => Date.now(),
  nextCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0")
}) => {
  const requestCode = async (rawPhone) => {
    const phone = normalizeRuMobile(rawPhone)
    if (!phone.ok) return { status: 400, body: { ok: false, message: phone.message } }
    if (!sms.configured) {
      return { status: 503, body: { ok: false, message: sms.refusal } }
    }
    if (!store) {
      return { status: 503, body: { ok: false, message: "База не подключена. Код не создан, SMS не отправлены." } }
    }
    if (!issuer.configured) {
      return {
        status: 503,
        body: { ok: false, message: "Сессия не создаётся: нет серверного ключа базы. SMS не отправлены. Вход по почте работает." }
      }
    }

    const latest = await store.latest(phone.phone)
    if (latest && !latest.consumedAt && now() - asTime(latest.createdAt) < COOLDOWN_MS) {
      return { status: 429, body: { ok: false, message: "Подождите минуту и запросите код снова. Сейчас SMS не отправлены." } }
    }

    const code = nextCode()
    const salt = randomBytes(16).toString("hex")
    await store.consumeOpen(phone.phone)
    await store.insert({
      phone: phone.phone,
      codeHash: hashCode(code, salt),
      codeSalt: salt,
      expiresAt: new Date(now() + CODE_TTL_MS).toISOString(),
      createdAt: now(),
      maxAttempts: MAX_ATTEMPTS
    })

    let sent = { ok: false, message: "Кабинет SMS не принял сообщение. Код не отправлен." }
    try {
      sent = await sms.send(phone.phone, `Светлый Яр: код ${code}. Никому его не говорите.`)
    } catch {
      sent = { ok: false, message: "Кабинет SMS не принял сообщение. Код не отправлен." }
    }
    if (!sent.ok) {
      await store.consumeOpen(phone.phone)
      return { status: 502, body: { ok: false, message: sent.message } }
    }
    return { status: 200, body: { ok: true, message: "Если кабинет принял номер, SMS уже уходит. Код действует 5 минут." } }
  }

  const verifyCode = async (rawPhone, rawCode) => {
    const phone = normalizeRuMobile(rawPhone)
    if (!phone.ok) return { status: 400, body: { ok: false, message: phone.message } }
    const code = String(rawCode ?? "").replace(/\D/g, "")
    if (!/^\d{6}$/.test(code)) {
      return { status: 400, body: { ok: false, message: "Нужны 6 цифр кода. Вход не выполнен." } }
    }
    if (!store || !issuer.configured) {
      return { status: 503, body: { ok: false, message: "Проверка кода на сервере не настроена. Вход не выполнен." } }
    }

    const row = await store.latestOpen(phone.phone)
    if (!row) {
      return { status: 400, body: { ok: false, message: "Код не запрашивали или он уже использован. Вход не выполнен." } }
    }
    if (asTime(row.expiresAt) <= now()) {
      await store.consume(row.id)
      return { status: 400, body: { ok: false, message: "Срок кода вышел. Запросите новый. Вход не выполнен." } }
    }
    if (row.attempts >= row.maxAttempts) {
      await store.consume(row.id)
      return { status: 429, body: { ok: false, message: "Слишком много попыток. Запросите новый код." } }
    }

    const match = sameHash(hashCode(code, row.codeSalt), row.codeHash)
    const attempts = row.attempts + 1
    if (!match) {
      await store.mark(row.id, {
        attempts,
        consumedAt: attempts >= row.maxAttempts ? new Date(now()).toISOString() : null
      })
      const left = row.maxAttempts - attempts
      return {
        status: 400,
        body: {
          ok: false,
          message: left > 0 ? `Код не подошёл. Осталось попыток: ${left}.` : "Слишком много попыток. Запросите новый код."
        }
      }
    }

    const session = await issuer.issue(phone.phone)
    if (!session.ok) {
      return { status: 503, body: { ok: false, message: session.message } }
    }
    await store.consume(row.id)
    return {
      status: 200,
      body: { ok: true, message: "Вы вошли. Можно заполнить карточку.", session: session.session }
    }
  }

  return { requestCode, verifyCode }
}
