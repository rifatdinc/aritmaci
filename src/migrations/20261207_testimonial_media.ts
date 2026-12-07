import { type MigrateUpArgs, sql } from '@payloadcms/db-sqlite'

const columns = [
  ['published', 'integer DEFAULT false'],
  ['poster_id', 'integer REFERENCES testimonial_photos(id) ON DELETE SET NULL'],
  ['captions', 'text'],
  ['url', 'text'],
  ['thumbnail_u_r_l', 'text'],
  ['filename', 'text'],
  ['mime_type', 'text'],
  ['filesize', 'numeric'],
  ['width', 'numeric'],
  ['height', 'numeric'],
  ['focal_x', 'numeric'],
  ['focal_y', 'numeric'],
] as const

export async function up({ db }: { db: Pick<MigrateUpArgs['db'], 'run' | 'all'> }) {
  await db.run(sql`CREATE TABLE IF NOT EXISTS testimonial_photos (
    id integer PRIMARY KEY NOT NULL,
    alt text NOT NULL,
    updated_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    created_at text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    url text,
    thumbnail_u_r_l text,
    filename text,
    mime_type text,
    filesize numeric,
    width numeric,
    height numeric,
    focal_x numeric,
    focal_y numeric
  )`)
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS testimonial_photos_updated_at_idx ON testimonial_photos (updated_at)`,
  )
  await db.run(
    sql`CREATE INDEX IF NOT EXISTS testimonial_photos_created_at_idx ON testimonial_photos (created_at)`,
  )
  await db.run(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS testimonial_photos_filename_idx ON testimonial_photos (filename)`,
  )

  const existing = await db.all<{ name: string }>(sql`PRAGMA table_info('testimonials')`)
  const existingNames = new Set(existing.map(({ name }) => name))

  for (const [name, definition] of columns) {
    if (!existingNames.has(name)) {
      await db.run(sql.raw(`ALTER TABLE testimonials ADD COLUMN ${name} ${definition}`))
    }
  }

  // Keep existing editorial reviews visible while retiring the three sample records.
  if (!existingNames.has('published')) {
    await db.run(sql`UPDATE testimonials SET published = CASE
      WHEN (author = 'Selim Karaca' AND location = 'Gölcük / Kocaeli' AND product_name = 'Evsel 5 Aşamalı Kapalı Kasa RO Sistemi')
        OR (author = 'Merve Aydın' AND location = 'Başiskele / Kocaeli' AND product_name = 'Reçineli Su Yumuşatma + Mutfak RO')
        OR (author = 'Kerem Yılmaz (İşletme Sahibi)' AND location = 'İzmit / Kocaeli' AND product_name = 'Kurumsal Kafe RO Sistemi')
      THEN false ELSE true END`)
  }

  await db.run(sql`CREATE INDEX IF NOT EXISTS testimonials_poster_idx ON testimonials (poster_id)`)
  await db.run(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS testimonials_filename_idx ON testimonials (filename)`,
  )
}

export async function down({ db }: MigrateUpArgs) {
  await db.run(sql`DROP INDEX IF EXISTS testimonials_filename_idx`)
  await db.run(sql`DROP INDEX IF EXISTS testimonials_poster_idx`)
  for (const [name] of columns) {
    await db.run(sql.raw(`ALTER TABLE testimonials DROP COLUMN ${name}`))
  }
  await db.run(sql`DROP TABLE testimonial_photos`)
}
