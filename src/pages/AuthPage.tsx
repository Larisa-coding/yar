import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Field, TextInput } from "../components/ui/Field"
import { Notice } from "../components/ui/Notice"
import { supabaseConfigured } from "../lib/env"
import { usePageTitle } from "../lib/usePageTitle"
import { supabase } from "../lib/supabase"
import { requestPhoneCode, verifyPhoneCode } from "../services/phoneAuth"
import { startYandexLogin } from "../services/yandexAuth"
import { useAuth } from "../state/AuthProvider"

export const AuthPage = () => {
  usePageTitle("Вход")
  const { email, refresh } = useAuth()
  const [address, setAddress] = useState("")
  const [code, setCode] = useState("")
  const [phone, setPhone] = useState("+7")
  const [smsCode, setSmsCode] = useState("")
  const [notice, setNotice] = useState("")
  const [sent, setSent] = useState(false)
  const [smsSent, setSmsSent] = useState(false)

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

  const handlePhone = async (event: FormEvent) => {
    event.preventDefault()
    const result = await requestPhoneCode(phone)
    if (!result.ok) {
      setSmsSent(false)
      setNotice(result.message)
      return
    }
    setSmsSent(true)
    setNotice("Если кабинет принял номер, SMS уже уходит. Код действует 5 минут.")
  }

  const handleSmsCode = async (event: FormEvent) => {
    event.preventDefault()
    const result = await verifyPhoneCode(phone, smsCode)
    if (!result.ok || !result.session) {
      setNotice(result.message)
      return
    }
    if (!supabase) {
      setNotice("Код на сервере принят, но браузер не подключён к базе. Сессия не сохранена.")
      return
    }
    const { error } = await supabase.auth.setSession(result.session)
    if (error) {
      console.error(error)
      setNotice("Сессия не сохранилась. Вход не выполнен.")
      return
    }
    await refresh()
    setNotice("Вы вошли. Можно заполнить карточку.")
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 pr-20 md:pr-0">
      <h1 className="text-4xl text-pine">Войти</h1>
      <p>Основной вход — через Яндекс. Если провайдер в базе не включён, кнопка прямо говорит об этом. Почта остаётся. Код по SMS — запасной путь, не главный.</p>
      {email ? <Notice tone="ok">Вы уже вошли как {email}. <Link to="/profile" className="font-bold">Открыть профиль</Link></Notice> : null}
      {notice ? <Notice>{notice}</Notice> : null}
      <div className="glass space-y-4 p-5">
        <Button type="button" onClick={() => void handleYandex()}>Войти через Яндекс</Button>
      </div>
      <h2 className="text-3xl text-pine">Или по почте</h2>
      <form className="glass space-y-4 p-5" onSubmit={(event) => void handleSend(event)}>
        <Field label="Электронная почта">
          <TextInput type="email" autoComplete="email" value={address} onChange={(event) => setAddress(event.target.value)} />
        </Field>
        <Button type="submit">Получить письмо</Button>
      </form>
      {sent ? (
        <form className="glass space-y-4 p-5" onSubmit={(event) => void handleCode(event)}>
          <Field label="Код из письма" hint="Можно вместо этого просто нажать ссылку в письме.">
            <TextInput inputMode="numeric" value={code} onChange={(event) => setCode(event.target.value)} />
          </Field>
          <Button type="submit" tone="quiet">Войти по коду</Button>
        </form>
      ) : null}
      <h2 className="text-3xl text-pine">Код по SMS</h2>
      <form className="glass space-y-4 p-5" onSubmit={(event) => void handlePhone(event)}>
        <Field label="Мобильный телефон" hint="Формат +7. Личный номер как имя отправителя не используется.">
          <TextInput type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </Field>
        <Button type="submit">Получить код по SMS</Button>
      </form>
      {smsSent ? (
        <form className="glass space-y-4 p-5" onSubmit={(event) => void handleSmsCode(event)}>
          <Field label="Код из SMS">
            <TextInput inputMode="numeric" autoComplete="one-time-code" value={smsCode} onChange={(event) => setSmsCode(event.target.value)} />
          </Field>
          <Button type="submit">Войти по коду из SMS</Button>
        </form>
      ) : null}
    </div>
  )
}
