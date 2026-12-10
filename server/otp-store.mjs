import { randomBytes } from "node:crypto"
import pg from "pg"

export const memoryStore = () => {
  const rows = []
  const newest = (list) => list.slice().sort((a, b) => b.createdAt - a.createdAt)[0] ?? null
  return {
    async latest(phone) {
      return newest(rows.filter((row) => row.phone === phone))
    },
    async latestOpen(phone) {
      return newest(rows.filter((row) => row.phone === phone && !row.consumedAt))
    },
    async insert(row) {
      rows.push({ id: randomBytes(8).toString("hex"), attempts: 0, consumedAt: null, ...row })
    },
    async consumeOpen(phone) {
      const at = new Date().toISOString()
      for (const row of rows) {
        if (row.phone === phone && !row.consumedAt) row.consumedAt = at
      }
    },
    async consume(id) {
      const row = rows.find((item) => item.id === id)
      if (row) row.consumedAt = new Date().toISOString()
    },
    async mark(id, patch) {
      const row = rows.find((item) => item.id === id)
      if (!row) return
      row.attempts = patch.attempts
      if (patch.consumedAt) row.consumedAt = patch.consumedAt
    }
  }
}

const mapRow = (row) =>
  row
    ? {
        id: row.id,
        phone: row.phone,
        codeHash: row.code_hash,
        codeSalt: row.code_salt,
        expiresAt: row.expires_at,
        attempts: row.attempts,
        maxAttempts: row.max_attempts,
        consumedAt: row.consumed_at,
        createdAt: new Date(row.created_at).getTime()
      }
    : null

export const createPgStore = (connectionString) => {
  const pool = new pg.Pool({ connectionString, max: 2 })
  const query = (text, params) => pool.query(text, params)
  return {
    query,
    async latest(phone) {
      const { rows } = await query(
        `select id, phone, code_hash, code_salt, expires_at, attempts, max_attempts, consumed_at, created_at
         from public.phone_otps where phone = $1 order by created_at desc limit 1`,
        [phone]
      )
      return mapRow(rows[0])
    },
    async latestOpen(phone) {
      const { rows } = await query(
        `select id, phone, code_hash, code_salt, expires_at, attempts, max_attempts, consumed_at, created_at
         from public.phone_otps
         where phone = $1 and consumed_at is null
         order by created_at desc limit 1`,
        [phone]
      )
      return mapRow(rows[0])
    },
    async insert(row) {
      await query(
        `insert into public.phone_otps (phone, code_hash, code_salt, expires_at, max_attempts, created_at)
         values ($1, $2, $3, $4, $5, to_timestamp($6 / 1000.0))`,
        [row.phone, row.codeHash, row.codeSalt, row.expiresAt, row.maxAttempts, row.createdAt]
      )
    },
    async consumeOpen(phone) {
      await query(
        `update public.phone_otps set consumed_at = now() where phone = $1 and consumed_at is null`,
        [phone]
      )
    },
    async consume(id) {
      await query(`update public.phone_otps set consumed_at = now() where id = $1`, [id])
    },
    async mark(id, patch) {
      await query(`update public.phone_otps set attempts = $2, consumed_at = coalesce($3, consumed_at) where id = $1`, [
        id,
        patch.attempts,
        patch.consumedAt
      ])
    }
  }
}
