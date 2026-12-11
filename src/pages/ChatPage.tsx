import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Button } from "../components/ui/Button"
import { Notice } from "../components/ui/Notice"
import { TextInput } from "../components/ui/Field"
import { usePageTitle } from "../lib/usePageTitle"
import { chatFullMessage, listDirectMessages, openDirectThread, sendDirectMessage, type DirectMessage } from "../services/directChatService"
import { loadNeighbors } from "../services/profileService"
import { useAuth } from "../state/AuthProvider"

export const ChatPage = () => {
  const { peerId = "" } = useParams()
  const { profile } = useAuth()
  const [name, setName] = useState("Сосед")
  const [threadId, setThreadId] = useState("")
  const [items, setItems] = useState<DirectMessage[]>([])
  const [text, setText] = useState("")
  const [notice, setNotice] = useState("")
  usePageTitle("Чат")

  const load = async (id: string) => {
    const result = await listDirectMessages(id)
    if (result.ok) setItems(result.data)
    else setNotice(result.message)
  }

  useEffect(() => {
    if (!profile || !peerId) return
    void loadNeighbors().then((people) => {
      if (people.ok) {
        const person = people.data.find((item) => item.id === peerId)
        if (person) setName(person.displayName)
      }
    })
    void openDirectThread(profile.id, peerId).then(async (opened) => {
      if (!opened.ok) {
        setNotice(opened.message)
        return
      }
      setThreadId(opened.data)
      await load(opened.data)
    })
  }, [profile?.id, peerId])

  const full = items.length >= 30

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-4xl text-pine">{name}</h1>
      <p className="text-sm text-muted">Личная переписка на сайте. Общей ленты здесь нет.</p>
      <Link to="/notifications" className="text-sm font-medium text-spruce">Все чаты</Link>
      {notice ? <Notice>{notice}</Notice> : null}
      {!profile ? <Notice>Чтобы написать соседу, войдите. <Link to="/auth" className="font-medium">Войти</Link></Notice> : null}
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className={`glass-card max-w-[85%] p-3 text-sm ${item.authorId === profile?.id ? "ml-auto" : ""}`}>
            {item.body}
          </li>
        ))}
      </ul>
      {profile && full ? <p className="glass-card p-4">{chatFullMessage}</p> : null}
      {profile && threadId && !full ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void sendDirectMessage(threadId, profile.id, text).then(async (result) => {
              if (!result.ok) {
                setNotice(result.message)
                return
              }
              setText("")
              setNotice("")
              await load(threadId)
            })
          }}
        >
          <TextInput value={text} maxLength={500} aria-label="Сообщение" onChange={(event) => setText(event.target.value)} />
          <Button type="submit">Отправить</Button>
        </form>
      ) : null}
    </div>
  )
}
