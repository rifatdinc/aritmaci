import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll } from 'vitest'

const directory = mkdtempSync(path.join(tmpdir(), 'aritman-vitest-'))
process.env.DATABASE_URL = `file:${path.join(directory, 'test.db')}`
process.env.PAYLOAD_SECRET = 'aritman-isolated-integration-testing-secret'

afterAll(() => rmSync(directory, { recursive: true, force: true }))
