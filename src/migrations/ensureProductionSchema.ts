import { sql } from '@payloadcms/db-sqlite'
import type { DatabaseAdapter } from 'payload'
import { migrations } from './index'

export async function ensureProductionSchema({ drizzle }: DatabaseAdapter) {
  // This baseline also adopts installations previously created with Payload's dev schema push.
  await drizzle.transaction(
    async (db) => {
      const tables = await db.all(sql`SELECT name FROM sqlite_master
      WHERE type = 'table' AND name = 'payload_migrations'`)

      const applied = tables.length
        ? await db.all<{ name: string }>(sql`SELECT name FROM payload_migrations`)
        : []
      const appliedNames = new Set(applied.map(({ name }) => name))

      for (const { name, up } of migrations) {
        if (appliedNames.has(name)) continue

        await up({ db })
        await db.run(sql`DELETE FROM payload_migrations WHERE name = 'dev' AND batch = -1`)
        await db.run(sql`INSERT INTO payload_migrations (name, batch)
        SELECT ${name}, COALESCE(MAX(batch), 0) + 1 FROM payload_migrations`)
      }
    },
    { behavior: 'immediate' },
  )
}
