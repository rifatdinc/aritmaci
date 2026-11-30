import { sql } from '@payloadcms/db-sqlite'
import type { DatabaseAdapter } from 'payload'
import { up } from './20261130_124430_baseline'

const name = '20261130_124430_baseline'

export async function ensureProductionSchema({ drizzle }: DatabaseAdapter) {
  // This baseline also adopts installations previously created with Payload's dev schema push.
  await drizzle.transaction(
    async (db) => {
      const tables = await db.all(sql`SELECT name FROM sqlite_master
      WHERE type = 'table' AND name = 'payload_migrations'`)
      if (tables.length) {
        const applied = await db.all(sql`SELECT id FROM payload_migrations WHERE name = ${name}`)
        if (applied.length) return
      }

      await up({ db })
      await db.run(sql`DELETE FROM payload_migrations WHERE name = 'dev' AND batch = -1`)
      await db.run(sql`INSERT INTO payload_migrations (name, batch)
      SELECT ${name}, COALESCE(MAX(batch), 0) + 1 FROM payload_migrations`)
    },
    { behavior: 'immediate' },
  )
}
