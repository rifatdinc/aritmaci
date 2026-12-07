import { sql, type MigrateUpArgs } from '@payloadcms/db-sqlite'

export async function up({ db }: { db: Pick<MigrateUpArgs['db'], 'run' | 'all'> }) {
  const columns = await db.all<{ name: string }>(sql`PRAGMA table_info('testimonials')`)
  if (!columns.some(({ name }) => name === 'kind')) {
    await db.run(sql`ALTER TABLE testimonials ADD COLUMN kind text DEFAULT 'review' NOT NULL`)
  }
}

export async function down({ db }: MigrateUpArgs) {
  await db.run(sql`ALTER TABLE testimonials DROP COLUMN kind`)
}
