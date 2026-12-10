const trimmed = (value: string | undefined) => value?.trim() ?? ""

const placeholder = (value: string) =>
  value.length === 0 ||
  value.includes("your-project") ||
  value.startsWith("YOUR_") ||
  value.includes("…") ||
  value.endsWith("...") ||
  value === "pk_live_" ||
  value === "sk_live_"

const secretKey = (value: string) => value.startsWith("sk_") || value.startsWith("sb_secret")

const publicKey = (value: string) => !placeholder(value) && !secretKey(value)

/** Публичный адрес Data API базы yar-base. Пароля в нём нет. */
const dataApiUrl = "https://data.layero.ru/yarbase"

const layeroUrl = trimmed(import.meta.env.VITE_LAYERO_DATA_URL)
const layeroKey = trimmed(import.meta.env.VITE_LAYERO_DATA_KEY)
const legacyUrl = trimmed(import.meta.env.VITE_SUPABASE_URL)
const legacyKey = trimmed(import.meta.env.VITE_SUPABASE_ANON_KEY)

const layeroReady = publicKey(layeroKey)
const legacyReady = publicKey(legacyKey) && !placeholder(legacyUrl)

export const supabaseUrl = layeroReady ? (placeholder(layeroUrl) ? dataApiUrl : layeroUrl) : legacyUrl
export const supabaseAnonKey = layeroReady ? layeroKey : legacyReady ? legacyKey : ""
export const supabaseConfigured = layeroReady || legacyReady
export const demoExamplesEnabled = import.meta.env.VITE_SHOW_DEMO_EXAMPLES === "true"
export const vapidPublicKey = trimmed(import.meta.env.VITE_VAPID_PUBLIC_KEY)

export const firebasePublicConfig = {
  apiKey: trimmed(import.meta.env.VITE_FIREBASE_API_KEY),
  projectId: trimmed(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  senderId: trimmed(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: trimmed(import.meta.env.VITE_FIREBASE_APP_ID),
  vapidKey: trimmed(import.meta.env.VITE_FIREBASE_VAPID_KEY)
}

export const fcmConfigured = Object.values(firebasePublicConfig).every((value) => value.length > 0)
export const webPushConfigured = vapidPublicKey.length > 0
