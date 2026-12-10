import { randomBytes } from "node:crypto"

const refused = "Сессия не создаётся: нет серверного ключа базы. Вход не выполнен."

export const createSessionIssuer = ({ url, secret, fetchImpl = globalThis.fetch, query = null }) => {
  const key = typeof secret === "string" ? secret.trim() : ""
  if (!key.startsWith("sk_")) {
    return { configured: false, issue: async () => ({ ok: false, message: refused }) }
  }

  const headers = { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }

  return {
    configured: true,
    async issue(phone) {
      const email = `${phone.replace("+", "")}@phone.svetly-yar.invalid`
      const password = randomBytes(24).toString("base64url")
      let userId = null
      if (query) {
        const found = await query(`select id from auth.users where email = $1 limit 1`, [email])
        userId = found.rows[0]?.id ?? null
      }
      if (!userId) {
        const created = await fetchImpl(`${url}/auth/v1/admin/users`, {
          method: "POST",
          headers,
          body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { phone } })
        })
        const body = await created.json().catch(() => ({}))
        userId = body.id ?? body.user?.id ?? null
        if (!created.ok || !userId) return { ok: false, message: "Пользователь в базе не создан. Вход не выполнен." }
      } else {
        const updated = await fetchImpl(`${url}/auth/v1/admin/users/${userId}`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ password, email_confirm: true })
        })
        if (!updated.ok) return { ok: false, message: "Сессия не создана. Вход не выполнен." }
      }

      const tokenRes = await fetchImpl(`${url}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email, password })
      })
      const token = await tokenRes.json().catch(() => ({}))
      if (!tokenRes.ok || typeof token.access_token !== "string" || typeof token.refresh_token !== "string") {
        return { ok: false, message: "Сессия не создана. Вход не выполнен." }
      }
      if (query && userId) {
        await query(
          `update public.profile_private pp
             set phone = $1, phone_verified = true, updated_at = now()
           from public.profiles p
           where pp.profile_id = p.id and p.auth_user_id = $2`,
          [phone, userId]
        ).catch(() => {})
      }
      return { ok: true, session: { access_token: token.access_token, refresh_token: token.refresh_token } }
    }
  }
}
