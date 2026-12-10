import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { Session, User } from "@supabase/supabase-js"
import type { Profile, ProfilePrivate } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { supabase } from "../lib/supabase"
import { createMyProfile, loadMyPrivate, loadMyProfile } from "../services/profileService"
import { captureOAuthReturn } from "../services/sessionReturn"

type AuthValue = {
  configured: boolean
  loading: boolean
  signedIn: boolean
  email: string | null
  profile: Profile | null
  privateProfile: ProfilePrivate | null
  profileError: string
  authError: string
  refresh: () => Promise<void>
  signOut: () => Promise<string>
}

const AuthContext = createContext<AuthValue | null>(null)

const mailOf = (user: User) => {
  if (user.email) return user.email
  const meta = user.user_metadata?.email
  return typeof meta === "string" && meta.includes("@") ? meta : null
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [loading, setLoading] = useState(supabaseConfigured)
  const [signedIn, setSignedIn] = useState(false)
  const [email, setEmail] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [privateProfile, setPrivateProfile] = useState<ProfilePrivate | null>(null)
  const [profileError, setProfileError] = useState("")
  const [authError, setAuthError] = useState("")

  const applySession = useCallback(async (session: Session | null) => {
    const user = session?.user ?? null
    setSignedIn(Boolean(user))
    setEmail(user ? mailOf(user) : null)
    if (!user || !supabase) {
      setProfile(null)
      setPrivateProfile(null)
      setProfileError("")
      setLoading(false)
      return
    }
    let loaded = await loadMyProfile(user.id)
    if (loaded.ok && !loaded.data) loaded = await createMyProfile(user)
    if (!loaded.ok || !loaded.data) {
      setProfile(null)
      setPrivateProfile(null)
      setProfileError(loaded.ok ? "Карточка не появилась. Сохранение не начато." : loaded.message)
      setLoading(false)
      return
    }
    setProfileError("")
    setProfile(loaded.data)
    const hidden = await loadMyPrivate(loaded.data.id)
    setPrivateProfile(hidden.ok ? hidden.data : null)
    if (!hidden.ok) setProfileError(hidden.message)
    setLoading(false)
  }, [])

  const refresh = useCallback(async () => {
    const captured = await captureOAuthReturn()
    setAuthError(captured.error)
    if (!supabase) {
      setSignedIn(false)
      setLoading(false)
      return
    }
    await applySession(captured.session)
  }, [applySession])

  useEffect(() => {
    if (!supabase) {
      void refresh()
      return
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return
      void applySession(session)
    })
    void refresh()
    return () => data.subscription.unsubscribe()
  }, [applySession, refresh])

  const signOut = async () => {
    if (!supabase) return "База не подключена, выходить не из чего."
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error(error)
      return "Не получилось выйти. Попробуйте ещё раз."
    }
    setSignedIn(false)
    setEmail(null)
    setProfile(null)
    setPrivateProfile(null)
    setProfileError("")
    setAuthError("")
    return ""
  }

  const value = useMemo(
    () => ({ configured: supabaseConfigured, loading, signedIn, email, profile, privateProfile, profileError, authError, refresh, signOut }),
    [loading, signedIn, email, profile, privateProfile, profileError, authError, refresh]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const value = useContext(AuthContext)
  if (!value) throw new Error("Вход читается только внутри приложения")
  return value
}
