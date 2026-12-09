const trimmed = (value: string | undefined) => value?.trim() ?? ""

const missing = (value: string) =>
  value.length === 0 || value.includes("your-project") || value.startsWith("YOUR_")

export const supabaseUrl = trimmed(import.meta.env.VITE_SUPABASE_URL)
export const supabaseAnonKey = trimmed(import.meta.env.VITE_SUPABASE_ANON_KEY)
export const supabaseConfigured = !missing(supabaseUrl) && !missing(supabaseAnonKey)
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
