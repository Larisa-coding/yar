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
  await client.query(`
    create table if not exists public.schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `)
  const existing = await client.query("select name from public.schema_migrations")
  const applied = new Set(existing.rows.map((row) => row.name))
  if (applied.size === 0) {
    const ready = await client.query(`
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'events' and column_name = 'place_lat'
    `)
    if (ready.rowCount) {
      for (const name of names) {
        if (name <= "20261210180000_event_place.sql") {
          await client.query("insert into public.schema_migrations (name) values ($1) on conflict do nothing", [name])
          applied.add(name)
        }
      }
      console.log("уже накатанные миграции отмечены")
    }
  }
  for (const name of names) {
    if (applied.has(name)) continue
    const sql = await readFile(path.join(directory, name), "utf8")
    await client.query("begin")
    await client.query(sql)
    await client.query("insert into public.schema_migrations (name) values ($1)", [name])
    await client.query("commit")
    console.log(`применено: ${name}`)
  }
} catch (error) {
  const message = error instanceof Error ? error.message : "ошибка базы"
  console.error(redact(message))
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
