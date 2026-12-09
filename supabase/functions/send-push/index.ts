// Серверная рассылка. Браузер её не вызывает: нужен service role.
// Без VAPID_PRIVATE_KEY и без FCM_SERVER_KEY функция ничего не отправляет
// и не пишет, что сообщения доставлены.

import { createClient } from "npm:@supabase/supabase-js@2"
import webpush from "npm:web-push@3.6.7"

type PushPayload = {
  title?: string
  message?: string
  userIds?: string[]
}

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  })

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return json({ configured: false, delivered: 0, reason: "method" }, 405)
  }

  const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY") ?? ""
  const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY") ?? ""
  const fcmKey = Deno.env.get("FCM_SERVER_KEY") ?? ""
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? ""
  const header = request.headers.get("Authorization") ?? ""

  if (!serviceKey || header !== `Bearer ${serviceKey}`) {
    return json({ configured: Boolean(vapidPrivate || fcmKey), delivered: 0, reason: "forbidden" }, 401)
  }

  if (!vapidPublic || !vapidPrivate) {
    return json({
      configured: false,
      delivered: 0,
      reason: "push_not_configured",
      fcmPresent: Boolean(fcmKey)
    })
  }

  const payload = (await request.json().catch(() => ({}))) as PushPayload
  const title = (payload.title ?? "Светлый Яр").slice(0, 120)
  const message = (payload.message ?? "").slice(0, 240)
  if (!message) {
    return json({ configured: true, delivered: 0, reason: "empty" }, 400)
  }

  const db = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })
  let query = db
    .from("push_subscriptions")
    .select("id, token, keys, kind")
    .eq("is_active", true)
    .eq("kind", "webpush")
  if (payload.userIds && payload.userIds.length > 0) {
    query = query.in("user_id", payload.userIds.slice(0, 500))
  }
  const { data, error } = await query
  if (error) {
    return json({ configured: true, delivered: 0, reason: "read_failed" }, 500)
  }

  webpush.setVapidDetails(
    Deno.env.get("VAPID_SUBJECT") ?? "mailto:neighbors@localhost",
    vapidPublic,
    vapidPrivate
  )

  let delivered = 0
  for (const row of data ?? []) {
    const keys = row.keys as { p256dh?: string; auth?: string } | null
    if (!row.token || !keys?.p256dh || !keys.auth) continue
    try {
      await webpush.sendNotification(
        { endpoint: row.token, keys: { p256dh: keys.p256dh, auth: keys.auth } },
        JSON.stringify({ title, body: message })
      )
      delivered += 1
    } catch (sendError) {
      const statusCode =
        typeof sendError === "object" && sendError && "statusCode" in sendError
          ? Number(sendError.statusCode)
          : 0
      if (statusCode === 404 || statusCode === 410) {
        await db.from("push_subscriptions").update({ is_active: false }).eq("id", row.id)
      }
    }
  }

  return json({ configured: true, delivered, fcmUsed: false })
})
