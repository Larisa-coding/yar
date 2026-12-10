import { Music, Pause, Play } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "../ui/Button"

export const MusicPlayer = ({ enabled, trackUrl }: { enabled: boolean; trackUrl: string | null }) => {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(() => {
    const saved = Number(localStorage.getItem("sy-player-volume"))
    return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.4
  })
  const [note, setNote] = useState("")

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
    localStorage.setItem("sy-player-volume", String(volume))
  }, [volume])

  if (!enabled) return null

  const handleToggle = async () => {
    const audio = audioRef.current
    if (!audio || !trackUrl) return
    if (!audio.paused) {
      audio.pause()
      setPlaying(false)
      return
    }
    try {
      await audio.play()
      setPlaying(true)
      setNote("")
    } catch (error) {
      console.error(error)
      setPlaying(false)
      setNote("Браузер не дал включить звук. Нажмите ещё раз.")
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="grid h-11 w-11 place-items-center rounded-[18px] border border-line/30 bg-white text-ink hover:-translate-y-0.5"
        aria-label="Музыка"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Music aria-hidden />
      </button>
      {open ? (
        <div className="fixed inset-x-3 top-20 z-30 border border-line/20 bg-white p-4 shadow-soft sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72">
          <p className="font-bold text-spruce">Тихая музыка</p>
          <p className="mt-1 text-base text-ink/80">
            {trackUrl
              ? "Сама не включается. Громкость запоминаем на этом устройстве."
              : "Трек ещё не загружен. Председатель может добавить свой файл, на который есть права."}
          </p>
          {trackUrl ? <audio ref={audioRef} src={trackUrl} preload="none" onPause={() => setPlaying(false)} /> : null}
          <div className="mt-3 flex items-center gap-2">
            <Button tone="quiet" onClick={() => void handleToggle()} disabled={!trackUrl} aria-label={playing ? "Пауза" : "Включить"}>
              {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
              {playing ? "Пауза" : "Включить"}
            </Button>
          </div>
          <label className="mt-3 block text-base font-bold">
            Громкость
            <input
              className="mt-2 w-full"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              aria-label="Громкость"
              onChange={(event) => setVolume(Number(event.target.value))}
            />
          </label>
          {note ? <p className="mt-2 text-clay">{note}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
