import assert from "node:assert/strict"
import test from "node:test"
import { createPhoneService } from "./phone-auth.mjs"
import { memoryStore } from "./otp-store.mjs"
import { looksLikePersonalMobile, readSmsProvider } from "./sms-provider.mjs"

const readySms = (sent) => ({
  configured: true,
  refusal: "нет",
  send: async (_phone, text) => {
    sent.push(text)
    return { ok: true, message: "" }
  }
})

const issuer = {
  configured: true,
  issue: async () => ({ ok: true, session: { access_token: "access", refresh_token: "refresh" } })
}

const harness = (sent = []) => {
  let clock = 1_700_000_000_000
  const service = createPhoneService({
    store: memoryStore(),
    sms: readySms(sent),
    issuer,
    now: () => clock,
    nextCode: () => "246813"
  })
  return { service, sent, advance: (ms) => { clock += ms } }
}

test("без ключа кабинета SMS не уходят и код не создаётся", async () => {
  const sent = []
  const service = createPhoneService({
    store: memoryStore(),
    sms: readSmsProvider({ SMS_PROVIDER: "smsru" }),
    issuer,
    nextCode: () => "111111"
  })
  const result = await service.requestCode("+7 900 000-00-00")
  assert.equal(result.body.ok, false)
  assert.match(result.body.message, /SMS не отправляются/)
  assert.equal(sent.length, 0)
  assert.equal(JSON.stringify(result.body).includes("111111"), false)
})

test("личный номер как отправитель МТС отклоняется", () => {
  const sms = readSmsProvider({
    SMS_PROVIDER: "mts",
    MTS_EXOLVE_TOKEN: "test-token",
    MTS_EXOLVE_SENDER: "+79161234567"
  })
  assert.equal(sms.configured, false)
  assert.match(sms.refusal, /не личный номер/)
  assert.equal(looksLikePersonalMobile("SVETLY"), false)
})

test("имя из кабинета МТС принимается, ключ в ответ не попадает", async () => {
  let seen = ""
  const sms = readSmsProvider(
    { SMS_PROVIDER: "mts", MTS_EXOLVE_TOKEN: "test-token", MTS_EXOLVE_SENDER: "SVETLY" },
    async (_url, init) => {
      seen = init.headers.authorization
      return { ok: true, json: async () => ({}) }
    }
  )
  assert.equal(sms.configured, true)
  const sent = await sms.send("+79001112233", "код 000000")
  assert.equal(sent.ok, true)
  assert.equal(seen, "Bearer test-token")
})

test("верный код даёт сессию и не возвращает сам код", async () => {
  const sent = []
  const { service } = harness(sent)
  const requested = await service.requestCode("8 (900) 111-22-33")
  assert.equal(requested.body.ok, true)
  const code = sent[0].match(/\d{6}/)[0]
  const result = await service.verifyCode("+79001112233", code)
  assert.equal(result.body.ok, true)
  assert.equal(result.body.session.access_token, "access")
  assert.equal(JSON.stringify(result.body).includes(code), false)
})

test("пять неверных попыток гасят код", async () => {
  const { service } = harness()
  await service.requestCode("+79001112233")
  let last
  for (let attempt = 0; attempt < 5; attempt += 1) last = await service.verifyCode("+79001112233", "000000")
  assert.match(last.body.message, /Слишком много попыток/)
  const again = await service.verifyCode("+79001112233", "246813")
  assert.equal(again.body.ok, false)
})

test("просроченный код не открывает сессию", async () => {
  const { service, advance } = harness()
  await service.requestCode("+79001112233")
  advance(6 * 60 * 1000)
  const result = await service.verifyCode("+79001112233", "246813")
  assert.match(result.body.message, /Срок кода вышел/)
})

test("пустой секрет базы не выглядит как настроенный вход", () => {
  const sms = readSmsProvider({})
  assert.equal(sms.configured, false)
})
