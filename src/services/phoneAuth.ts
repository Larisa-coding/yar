import { fail, ok, type Result } from "../lib/result"

type PhoneSession = { access_token: string; refresh_token: string }

type PhoneBody = {
  ok?: boolean
  message?: string
  code?: string
  session?: PhoneSession
}

const postPhone = async (path: string, body: { phone: string; code?: string }) => {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    })
    const data = (await response.json().catch(() => null)) as PhoneBody | null
    if (!data || typeof data.message !== "string") {
      return { ok: false as const, message: "Сервер входа по телефону не ответил. SMS не отправлены, вход не создан." }
    }
    const session =
      data.session && typeof data.session.access_token === "string" && typeof data.session.refresh_token === "string"
        ? { access_token: data.session.access_token, refresh_token: data.session.refresh_token }
        : undefined
    return { ok: Boolean(data.ok), message: data.message, session }
  } catch {
    return { ok: false as const, message: "Сервер входа по телефону не ответил. SMS не отправлены, вход не создан." }
  }
}

export const requestPhoneCode = async (phone: string): Promise<Result<null>> => {
  const result = await postPhone("/api/phone/request", { phone })
  if (!result.ok) return fail("not_configured", result.message)
  return ok(null)
}

export const verifyPhoneCode = async (phone: string, code: string) => postPhone("/api/phone/verify", { phone, code })
