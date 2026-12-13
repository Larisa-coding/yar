import { useEffect, useState } from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { Notice } from "../components/ui/Notice"
import type { PublicNeighbor } from "../domain/models"
import { usePageTitle } from "../lib/usePageTitle"
import { loadNeighbor } from "../services/profileService"
import { useAuth } from "../state/AuthProvider"

const hintedName = (state: unknown) => {
  if (!state || typeof state !== "object" || !("displayName" in state)) return ""
  const name = (state as { displayName?: unknown }).displayName
  return typeof name === "string" ? name.trim() : ""
}

export const NeighborPage = () => {
  const { id = "" } = useParams()
  const location = useLocation()
  const { signedIn, profile } = useAuth()
  const [person, setPerson] = useState<PublicNeighbor | null>(null)
  const [nameOnly, setNameOnly] = useState("")
  const [message, setMessage] = useState("")
  const [ready, setReady] = useState(false)
  const hinted = hintedName(location.state)
  usePageTitle(person?.displayName || nameOnly || hinted || "Карточка")

  useEffect(() => {
    setReady(false)
    void loadNeighbor(id).then((result) => {
      if (!result.ok) {
        setPerson(null)
        setNameOnly(hintedName(location.state))
        setMessage(result.message)
        setReady(true)
        return
      }
      setMessage("")
      if (result.data) {
        setPerson(result.data)
        setNameOnly("")
      } else {
        setPerson(null)
        setNameOnly(hintedName(location.state))
      }
      setReady(true)
    })
  }, [id, location.state])

  const name = person?.displayName || nameOnly || hinted
  const details = [person?.about, person?.occupation].filter(Boolean).join(" ")
  const tags = [...(person?.skills ?? []), ...(person?.interests ?? [])].filter(Boolean)

  return (
    <article className="plaque mx-auto max-w-xl space-y-4 p-5">
      <h1 className="text-4xl text-pine">{name || "Карточка"}</h1>
      {message ? <Notice tone="bad">{message}</Notice> : null}
      {!ready && !name ? <p>Открываем карточку…</p> : null}
      {ready && !name && !message ? <p>Такой карточки нет.</p> : null}
      {person?.avatarUrl ? <img src={person.avatarUrl} alt="" className="h-20 w-20 rounded-full object-cover" /> : null}
      {details ? <p className="text-lg leading-relaxed">{details}</p> : null}
      {person?.streetName ? <p className="text-lg">{person.streetName}</p> : null}
      {person?.services ? <p className="text-lg">{person.services}</p> : null}
      {person?.freeTime ? <p className="text-lg">{person.freeTime}</p> : null}
      {person?.howHelpful ? <p className="text-lg">{person.howHelpful}</p> : null}
      {tags.length > 0 ? <p className="text-lg">{tags.join(", ")}</p> : null}
      {person?.contactMethods ? <p className="text-lg">Связь: {person.contactMethods}</p> : null}
      {person?.openToChat && profile?.id !== person.id ? (
        <Link to={signedIn ? `/chats/${person.id}` : "/auth"} className="sage-pill">
          Написать
        </Link>
      ) : null}
    </article>
  )
}
