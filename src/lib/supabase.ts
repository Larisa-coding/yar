import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "./env"

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        ...(typeof window === "undefined" ? {} : { storage: window.localStorage })
      }
    })
  : null
