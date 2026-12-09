import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { Profile, ProfilePrivate } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { supabase } from "../lib/supabase"
import { loadMyPrivate, loadMyProfile } from "../services/profileService"

type AuthValue = {
  configured: boolean
  loading: boolean
  email: string | null
  profile: Profile | null
  privateProfile: ProfilePrivate | null
  refresh: () => Promise<void>
  signOut: () => Promise<string>
}

const AuthContext = createContext<AuthValue | null>(null)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [loading, setLoading] = useState(supabaseConfigured)
  const [email, setEmail] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [privateProfile, setPrivateProfile] = useState<ProfilePrivate | null>(null)

  const refresh = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      return
    }
    const { data, error } = await supabase.auth.getSession()
    if (error) console.error(error)
    const session = data.session
    setEmail(session?.user.email ?? null)
    if (!session) {
      setProfile(null)
      setPrivateProfile(null)
      setLoading(false)
      return
    }
    const loaded = await loadMyProfile(session.user.id)
    if (!loaded.ok) {
      console.error(loaded.message)
      setLoading(false)
      return
    }
    setProfile(loaded.data)
    if (loaded.data) {
      const hidden = await loadMyPrivate(loaded.data.id)
      setPrivateProfile(hidden.ok ? hidden.data : null)
      if (!hidden.ok) console.error(hidden.message)
    } else {
      setPrivateProfile(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange(() => {
      void refresh()
    })
    return () => data.subscription.unsubscribe()
  }, [refresh])

  const signOut = async () => {
    if (!supabase) return "База не подключена, выходить не из чего."
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error(error)
      return "Не получилось выйти. Попробуйте ещё раз."
    }
    setEmail(null)
    setProfile(null)
    setPrivateProfile(null)
    return ""
  }

  const value = useMemo(
    () => ({ configured: supabaseConfigured, loading, email, profile, privateProfile, refresh, signOut }),
    [loading, email, profile, privateProfile, refresh]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const value = useContext(AuthContext)
  if (!value) throw new Error("Вход читается только внутри приложения")
  return value
}
