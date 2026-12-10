import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const url = process.env.LAYERO_DATABASE_URL?.trim() ?? ""

if (!url) {
  console.error(
    "Нет LAYERO_DATABASE_URL. В панели Layero выдайте базу yar-base проекту yar. Со следующего деплоя переменная придёт сама. Пароль в репозиторий, в клиент Vite и в чат не кладём."
  )
  process.exit(1)
}

const redact = (value) => String(value).replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://[скрыто]")

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const directory = path.join(root, "supabase", "migrations")
const names = (await readdir(directory)).filter((name) => name.endsWith(".sql")).sort()

if (names.length === 0) {
  console.error("В supabase/migrations нет SQL-файлов.")
  process.exit(1)
}

const client = new pg.Client({ connectionString: url })

try {
  await client.connect()
  for (const name of names) {
    const sql = await readFile(path.join(directory, name), "utf8")
    await client.query(sql)
    console.log(`применено: ${name}`)
  }
} catch (error) {
  const message = error instanceof Error ? error.message : "ошибка базы"
  console.error(redact(message))
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
