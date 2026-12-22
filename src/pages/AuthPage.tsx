import { useEffect, useRef, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Field, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import { supabaseConfigured } from "../lib/env"
import { usePageTitle } from "../lib/usePageTitle"
import { supabase } from "../lib/supabase"
import { startYandexLogin } from "../services/yandexAuth"
import { useAuth } from "../state/AuthProvider"

export const AuthPage = () => {
  usePageTitle("Вход")
  const { signedIn, email, refresh } = useAuth()
  const [address, setAddress] = useState("")
  const [code, setCode] = useState("")
  const [notice, setNotice] = useState("")
  const [sent, setSent] = useState(false)
  const noticeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!notice) return
    noticeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" })
  }, [notice])

  const handleSend = async (event: FormEvent) => {
    event.preventDefault()
    if (!address.includes("@")) {
      setNotice("Нужна электронная почта. Письмо не отправлено.")
      return
    }
    if (!supabaseConfigured || !supabase) {
      setNotice("База не подключена. Письмо не отправлено, вход не создан.")
      return
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: address.trim(),
      options: { emailRedirectTo: window.location.origin }
    })
    if (error) {
      console.error(error)
      setNotice("Письмо не ушло. Проверьте адрес и почту базы. Вход не создан.")
      return
    }
    setSent(true)
    setNotice("Если адрес принят, на почте будут ссылка и код. Пароль не нужен.")
  }

  const handleCode = async (event: FormEvent) => {
    event.preventDefault()
    if (!supabase) {
      setNotice("База не подключена. Код не проверялся.")
      return
    }
    const { error } = await supabase.auth.verifyOtp({ email: address.trim(), token: code.trim(), type: "email" })
    if (error) {
      console.error(error)
      setNotice("Код не подошёл. Вход не выполнен.")
      return
    }
    await refresh()
    setNotice("Вы вошли. Можно заполнить карточку.")
  }

  const handleYandex = async () => {
    const result = await startYandexLogin()
    if (!result.ok) setNotice(result.message)
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 pr-20 md:pr-0">
      <h1 className="text-4xl text-pine">Войти</h1>
      <p>Вход через Яндекс или по почте. Если Яндекс в базе не включён, кнопка прямо говорит об этом.</p>
      {signedIn ? <Notice tone="ok">Вы уже вошли{email ? ` как ${email}` : ""}. <Link to="/profile" className="font-medium">Открыть профиль</Link></Notice> : null}
      {notice ? (
        <div ref={noticeRef}>
          <Notice>{notice}</Notice>
        </div>
      ) : null}
      <div className="plaque space-y-4 p-5">
        <Button type="button" onClick={() => void handleYandex()}>Войти через Яндекс</Button>
      </div>
      <h2 className="text-3xl text-pine">Или по почте</h2>
      <form className="plaque space-y-4 p-5" onSubmit={(event) => void handleSend(event)}>
        <Field label="Электронная почта">
          <TextInput type="email" autoComplete="email" value={address} onChange={(event) => setAddress(event.target.value)} />
        </Field>
        <Button type="submit">Получить письмо</Button>
      </form>
      {sent ? (
        <form className="plaque space-y-4 p-5" onSubmit={(event) => void handleCode(event)}>
          <Field label="Код из письма" hint="Можно вместо этого просто нажать ссылку в письме.">
            <TextInput inputMode="numeric" value={code} onChange={(event) => setCode(event.target.value)} />
          </Field>
          <Button type="submit" tone="quiet">Войти по коду</Button>
        </form>
      ) : null}
    </div>
  )
}
