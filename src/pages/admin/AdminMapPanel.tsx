import { useEffect, useState } from "react"
import { VillageMap } from "../../components/map/VillageMap"
import { Button } from "../../components/ui/Button"
import { Field, FileField, TextInput } from "../../components/ui/Field"
import { Notice } from "../../components/ui/Notice"
import { villageBounds } from "../../content/villageGeo"
import type { HouseMarker, MapMode, SchemaBounds, SiteSettings, Street } from "../../domain/models"
import { listHouses, listStreets, saveHouse, saveStreet, setHouseVisible, setStreetActive } from "../../services/mapService"
import { saveSettings } from "../../services/settingsService"
import { uploadImage } from "../../services/uploadService"

export const AdminMapPanel = ({
  settings,
  onSaved
}: {
  settings: SiteSettings
  onSaved: () => Promise<void>
}) => {
  const [streets, setStreets] = useState<Street[]>([])
  const [houses, setHouses] = useState<HouseMarker[]>([])
  const [mode, setMode] = useState<MapMode>(settings.mapMode)
  const [bounds, setBounds] = useState<SchemaBounds>(settings.schemaBounds ?? villageBounds)
  const [note, setNote] = useState(settings.mapAdminNote)
  const [notice, setNotice] = useState("")
  const [tool, setTool] = useState<"street" | "house">("street")
  const [streetName, setStreetName] = useState("")
  const [points, setPoints] = useState<[number, number][]>([])
  const [houseLabel, setHouseLabel] = useState("")
  const [streetId, setStreetId] = useState("")

  const load = async () => {
    const [streetResult, houseResult] = await Promise.all([listStreets(true), listHouses(true)])
    if (streetResult.ok) setStreets(streetResult.data)
    if (houseResult.ok) setHouses(houseResult.data)
  }

  useEffect(() => {
    void load()
  }, [])

  const handleClick = (lat: number, lng: number) => {
    if (tool === "street") setPoints((current) => [...current, [lng, lat]])
    else setNotice(`Точка дома: ${lat.toFixed(5)}, ${lng.toFixed(5)}. Нажмите «Поставить метку».`)
    if (tool === "house") setPoints([[lng, lat]])
  }

  const handleSaveStreet = async () => {
    if (streetName.trim().length < 2 || points.length < 2) {
      setNotice("Для улицы нужны название и хотя бы две точки. Ничего не записано.")
      return
    }
    const mid = points[Math.floor(points.length / 2)]
    const result = await saveStreet({
      name: streetName,
      geometry: { type: "LineString", coordinates: points },
      labelLat: mid[1],
      labelLng: mid[0]
    })
    setNotice(result.ok ? "Улица записана на схему." : result.message)
    if (result.ok) {
      setPoints([])
      setStreetName("")
      void load()
    }
  }

  const handleSaveHouse = async () => {
    if (!houseLabel.trim() || points.length === 0) {
      setNotice("Нужны подпись и точка на схеме. Метка не записана.")
      return
    }
    const [lng, lat] = points[points.length - 1]
    const result = await saveHouse({
      streetId: streetId || null,
      houseLabel,
      approximateLat: lat,
      approximateLng: lng
    })
    setNotice(result.ok ? "Метка схемы записана. Это не адрес жителя." : result.message)
    if (result.ok) void load()
  }

  const handleImage = async (file: File | null) => {
    if (!file) return
    const uploaded = await uploadImage("village", file)
    if (!uploaded.ok) {
      setNotice(uploaded.message)
      return
    }
    const result = await saveSettings({ ...settings, schemaImageUrl: uploaded.data, schemaBounds: bounds, mapMode: mode })
    setNotice(result.ok ? "Схема загружена." : result.message)
    if (result.ok) await onSaved()
  }

  const handleSaveMode = async () => {
    const result = await saveSettings({
      ...settings,
      mapMode: mode,
      schemaBounds: bounds,
      mapAdminNote: note
    })
    setNotice(result.ok ? "Режим карты сохранён для всего посёлка." : result.message)
    if (result.ok) await onSaved()
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-extrabold">Схема посёлка</h2>
      <p>Названия улиц из OpenStreetMap не подставляем: их там нет. Здесь председатель рисует свои.</p>
      {notice ? <Notice>{notice}</Notice> : null}
      <Field label="Режим">
        <select className="min-h-12 w-full rounded-2xl border border-sage px-4" value={mode} onChange={(event) => setMode(event.target.value as MapMode)}>
          <option value="osm">Только OpenStreetMap</option>
          <option value="both">Карта и схема</option>
          <option value="schema">Только схема</option>
        </select>
      </Field>
      <div className="grid gap-3 sm:grid-cols-4">
        {(["south", "west", "north", "east"] as const).map((key) => (
          <Field key={key} label={key}>
            <TextInput
              value={String(bounds[key])}
              onChange={(event) => setBounds({ ...bounds, [key]: Number(event.target.value) })}
            />
          </Field>
        ))}
      </div>
      <Field label="Заметка под картой">
        <TextInput value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      <Button onClick={() => void handleSaveMode()}>Сохранить режим</Button>
      <FileField label="Файл схемы" accept="image/jpeg,image/png,image/webp" onFile={(file) => void handleImage(file)} />
      <div className="flex flex-wrap gap-2">
        <Button tone={tool === "street" ? "primary" : "quiet"} onClick={() => { setTool("street"); setPoints([]) }}>Рисовать улицу</Button>
        <Button tone={tool === "house" ? "primary" : "quiet"} onClick={() => { setTool("house"); setPoints([]) }}>Ставить метку дома</Button>
      </div>
      <Field label="Название улицы">
        <TextInput value={streetName} onChange={(event) => setStreetName(event.target.value)} />
      </Field>
      <p>Точек в линии: {points.length}. Клик по карте добавляет точку.</p>
      <Button tone="quiet" onClick={() => void handleSaveStreet()}>Сохранить улицу</Button>
      <Field label="Подпись метки схемы">
        <TextInput value={houseLabel} onChange={(event) => setHouseLabel(event.target.value)} />
      </Field>
      <Field label="К какой улице относится метка">
        <select className="min-h-12 w-full rounded-2xl border border-sage px-4" value={streetId} onChange={(event) => setStreetId(event.target.value)}>
          <option value="">Без улицы</option>
          {streets.map((street) => (
            <option key={street.id} value={street.id}>{street.name}</option>
          ))}
        </select>
      </Field>
      <Button tone="quiet" onClick={() => void handleSaveHouse()}>Поставить метку</Button>
      <VillageMap
        events={[]}
        neighbors={[]}
        streets={streets.filter((street) => street.isActive)}
        houses={houses.filter((house) => house.isVisible)}
        mode={mode}
        schemaUrl={settings.schemaImageUrl}
        schemaBounds={bounds}
        showEvents={false}
        showNew={false}
        showHomes={false}
        showServices={false}
        onMapClick={handleClick}
        onHouseMove={(id, lat, lng) => {
          const house = houses.find((item) => item.id === id)
          if (!house) return
          void saveHouse({
            id,
            streetId: house.streetId,
            houseLabel: house.houseLabel,
            approximateLat: lat,
            approximateLng: lng
          }).then((result) => {
            setNotice(result.ok ? "Метку сдвинули." : result.message)
            if (result.ok) void load()
          })
        }}
      />
      <ul className="space-y-2">
        {streets.map((street) => (
          <li key={street.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3">
            <span>{street.name} · {street.source === "osm" ? "OSM" : "схема"} · {street.isActive ? "видна" : "скрыта"}</span>
            <Button tone="quiet" onClick={() => void setStreetActive(street.id, !street.isActive).then(() => void load())}>
              {street.isActive ? "Скрыть" : "Показать"}
            </Button>
          </li>
        ))}
        {houses.map((house) => (
          <li key={house.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3">
            <span>Метка {house.houseLabel}</span>
            <Button tone="quiet" onClick={() => void setHouseVisible(house.id, !house.isVisible).then(() => void load())}>
              {house.isVisible ? "Скрыть" : "Показать"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
