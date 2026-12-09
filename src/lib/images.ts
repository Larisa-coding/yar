import { fail, ok, type Result } from "./result"

const imageMimes = new Set(["image/jpeg", "image/png", "image/webp"])
const audioMimes = new Set(["audio/mpeg", "audio/mp4", "audio/webm", "audio/ogg", "audio/wav"])
const blockedExtensions = [".exe", ".js", ".html", ".svg", ".php", ".sh", ".bat", ".msi"]

const extensionOf = (name: string) => {
  const index = name.lastIndexOf(".")
  return index >= 0 ? name.slice(index).toLowerCase() : ""
}

const readHead = async (file: File) => new Uint8Array(await file.slice(0, 16).arrayBuffer())

const looksExecutable = (head: Uint8Array) =>
  (head[0] === 0x4d && head[1] === 0x5a) || head[0] === 0x3c || head[0] === 0x7f

const imageSignature = (head: Uint8Array, mime: string) => {
  const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff
  const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47
  const webp =
    head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 && head[8] === 0x57
  if (mime === "image/jpeg") return jpeg
  if (mime === "image/png") return png
  return webp
}

export type CheckedFile = { mime: string; extension: string }

export const inspectImage = async (file: File): Promise<Result<CheckedFile>> => {
  const extension = extensionOf(file.name)
  if (blockedExtensions.includes(extension)) {
    return fail("validation", "Такой тип файла загружать нельзя.")
  }
  if (!imageMimes.has(file.type)) {
    return fail("validation", "Нужна картинка JPEG, PNG или WebP.")
  }
  if (file.size > 5 * 1024 * 1024) {
    return fail("validation", "Картинка больше 5 МБ. Выберите файл поменьше.")
  }
  const head = await readHead(file)
  if (looksExecutable(head) || !imageSignature(head, file.type)) {
    return fail("validation", "Файл не похож на обычную картинку. Он не загружен.")
  }
  const extensionByMime: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  }
  return ok({ mime: file.type, extension: extensionByMime[file.type] })
}

export const inspectAudio = async (file: File): Promise<Result<CheckedFile>> => {
  const extension = extensionOf(file.name)
  if (blockedExtensions.includes(extension)) {
    return fail("validation", "Такой тип файла загружать нельзя.")
  }
  if (!audioMimes.has(file.type)) {
    return fail("validation", "Нужен звуковой файл MP3, OGG, WAV, M4A или WebM.")
  }
  if (file.size > 12 * 1024 * 1024) {
    return fail("validation", "Трек больше 12 МБ. Выберите файл покороче.")
  }
  const head = await readHead(file)
  if (looksExecutable(head)) {
    return fail("validation", "Файл не похож на звук. Он не загружен.")
  }
  const extensionByMime: Record<string, string> = {
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/wav": "wav"
  }
  return ok({ mime: file.type, extension: extensionByMime[file.type] })
}
