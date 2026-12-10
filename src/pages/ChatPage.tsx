import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Notice } from "../components/ui/Notice"
import type { ChatItem } from "../domain/models"
import { supabaseConfigured } from "../lib/env"
import { irkutskClock } from "../lib/time"
import { usePageTitle } from "../lib/usePageTitle"
import { deleteOwnMessage, listChat, searchChat, sendChat, subscribeToChat } from "../services/chatService"
import { sendReport } from "../services/favoriteService"
import { useAuth } from "../state/AuthProvider"
import { useSettings } from "../state/SettingsProvider"

export const ChatPage = () => {
  usePageTitle("Болталка")
  const { settings } = useSettings()
  const { signedIn, profile } = useAuth()
  const [items, setItems] = useState<ChatItem[]>([])
  const [found, setFound] = useState<ChatItem[]>([])
  const [query, setQuery] = useState("")
  const [text, setText] = useState("")
  const [message, setMessage] = useState("")
  const [searchError, setSearchError] = useState("")
  const [live, setLive] = useState(false)
  const [tick, setTick] = useState(0)
  const needle = query.trim().toLowerCase()

  const load = async () => {
    const result = await listChat()
    if (result.ok) {
      setItems(result.data)
      setTick((value) => value + 1)
      return
    }
    setMessage(result.message)
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    if (!profile) return
    return subscribeToChat((connected) => {
      setLive(connected)
      void load()
    })
  }, [profile?.id])

  useEffect(() => {
    if (!needle || !signedIn) {
      setFound([])
      setSearchError("")
      return
    }
    let cancel = false
    const timer = window.setTimeout(() => {
      void searchChat(query).then((result) => {
        if (cancel) return
        if (!result.ok) {
          setFound([])
          setSearchError(result.message)
          return
        }
        setFound(result.data)
        setSearchError("")
      })
    }, 250)
    return () => {
      cancel = true
      window.clearTimeout(timer)
    }
  }, [needle, query, signedIn, tick])

  const visible = useMemo(() => {
    if (!needle) return items
    const local = items.filter((item) => item.message.toLowerCase().includes(needle))
    const merged = new Map<string, ChatItem>()
    for (const item of local) merged.set(item.id, item)
    for (const item of found) merged.set(item.id, item)
    return [...merged.values()].sort((left, right) => left.createdAt.localeCompare(right.createdAt))
  }, [found, items, needle])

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
      <label className="block space-y-2">
        <span className="block text-lg font-medium text-ink">Поиск по сообщениям</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Слово из ленты"
          aria-label="Поиск по сообщениям"
          className="min-h-14 w-full rounded-xl border border-line/15 bg-white px-4 py-3 text-lg text-ink outline-none focus-visible:border-spruce"
        />
      </label>
      {!supabaseConfigured ? (
        <Notice tone="warn">Общая лента включится после подключения базы. Локально сообщение не считается отправленным соседям.</Notice>
      ) : null}
      {!profile ? (
        <Notice>
          Гость читает публичные сообщения и может их искать. Писать нельзя. <Link to="/auth" className="font-medium">Войти</Link>
        </Notice>
      ) : null}
      {profile ? <p>{live ? "Лента обновляется сама." : "Живое обновление ещё не подтвердилось. Лента читается при открытии."}</p> : null}
      {message ? <Notice>{message}</Notice> : null}
      {searchError ? <Notice tone="bad">{searchError}</Notice> : null}
      {needle && visible.length === 0 ? (
        <p>{signedIn ? "В загруженной ленте и в базе совпадений нет." : "В загруженных сообщениях совпадений нет."}</p>
      ) : null}
      <div className="space-y-3">
        {!needle && visible.length === 0 ? <p>{profile ? "Пока тишина. Можно написать первым." : "Публичных сообщений пока нет."}</p> : null}
        {visible.map((item) => (
          <article key={item.id} className="plaque p-4 shadow-soft">
            <p className="font-medium">{item.authorName}</p>
            <p className="whitespace-pre-wrap">{item.message}</p>
            <p className="mt-1 text-ink/70">{irkutskClock(item.createdAt)}</p>
            {profile ? (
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
            ) : null}
          </article>
        ))}
      </div>
      <div className="plaque space-y-3 p-4">
        <label className="block font-medium">
          Сообщение
          <textarea
            className="mt-2 min-h-32 w-full rounded-xl border border-line/15 bg-white px-4 py-3 disabled:opacity-60"
            value={text}
            maxLength={1000}
            disabled={!profile}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <Button onClick={() => void handleSend()} disabled={!profile}>
          Отправить
        </Button>
      </div>
    </div>
  )
}
