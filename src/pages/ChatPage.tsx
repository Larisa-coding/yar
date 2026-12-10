import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Notice } from "../components/ui/Notice"
import type { ChatItem } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { irkutskClock } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { deleteOwnMessage, listChat, sendChat, subscribeToChat } from "../services/chatService"
import { sendReport } from "../services/favoriteService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const ChatPage = () => {
  usePageTitle("Болталка")
  const { settings } = useSettings()
  const { profile } = useAuth()
  const [items, setItems] = useState<ChatItem[]>([])
  const [text, setText] = useState("")
  const [message, setMessage] = useState("")
  const [live, setLive] = useState(false)

  const load = async () => {
    const result = await listChat()
    if (result.ok) setItems(result.data)
    else setMessage(result.message)
  }

  useEffect(() => {
    if (!profile) return
    void load()
    return subscribeToChat((connected) => {
      setLive(connected)
      void load()
    })
  }, [profile?.id])

  if (!settings.sections.chat) return <Notice>Болталка выключена председателем.</Notice>

  const handleSend = async () => {
    if (!supabaseConfigured) {
      setMessage("Общая лента включится после подключения базы. Сообщение соседям не отправлено.")
      return
    }
    if (!profile) {
      setMessage("Гости не пишут. Сообщение не отправлено.")
      return
    }
    const result = await sendChat(profile.id, text)
    if (!result.ok) {
      setMessage(result.message)
      return
    }
    setText("")
    setMessage("Сообщение в ленте.")
    void load()
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-4xl text-pine">Болталка</h1>
      {!supabaseConfigured ? (
        <Notice tone="warn">Общая лента включится после подключения базы. Локально сообщение не считается отправленным соседям.</Notice>
      ) : null}
      {!profile ? (
        <Notice>
          Чтобы читать и писать, войдите. <Link to="/auth" className="font-bold">Войти</Link>
        </Notice>
      ) : null}
      {profile ? <p>{live ? "Лента обновляется сама." : "Живое обновление ещё не подтвердилось. Лента читается при открытии."}</p> : null}
      {message ? <Notice>{message}</Notice> : null}
      <div className="space-y-3">
        {profile && items.length === 0 ? <p>Пока тишина. Можно написать первым.</p> : null}
        {profile
          ? items.map((item) => (
              <article key={item.id} className="glass p-4 shadow-soft">
                <p className="font-bold">{item.authorName}</p>
                <p className="whitespace-pre-wrap">{item.message}</p>
                <p className="mt-1 text-ink/70">{irkutskClock(item.createdAt)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.authorId === profile.id ? (
                    <Button tone="quiet" onClick={() => void deleteOwnMessage(item.id).then((result) => setMessage(result.ok ? "Сообщение скрыто." : result.message))}>
                      Удалить своё
                    </Button>
                  ) : (
                    <Button
                      tone="ghost"
                      onClick={() => {
                        const reason = window.prompt("Что не так с сообщением?")
                        if (!reason) return
                        void sendReport(profile.id, "message", item.id, reason).then((result) => setMessage(result.ok ? "Жалоба отправлена." : result.message))
                      }}
                    >
                      Пожаловаться
                    </Button>
                  )}
                </div>
              </article>
            ))
          : null}
      </div>
      <div className="glass space-y-3 p-4">
        <label className="block font-bold">
          Сообщение
          <textarea className="mt-2 min-h-24 w-full rounded-[18px] border border-line/30 bg-milk px-4 py-3" value={text} maxLength={1000} onChange={(event) => setText(event.target.value)} />
        </label>
        <Button onClick={() => void handleSend()}>Отправить</Button>
      </div>
    </div>
  )
}
