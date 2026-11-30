import Database from 'better-sqlite3'
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { shared } from './shared'

// One file in DATA_DIR, which is a Docker volume in production so it survives deploys
const DATA_DIR = process.env.DATA_DIR ?? join(process.cwd(), 'data')

// Each entry upgrades the schema by one version; never edit an entry that has shipped
const MIGRATIONS = [
  `CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE chats (
     id INTEGER PRIMARY KEY,
     created_at INTEGER NOT NULL,
     conversation_id TEXT NOT NULL,
     ip_hash TEXT NOT NULL,
     lang TEXT NOT NULL,
     model TEXT NOT NULL,
     question TEXT NOT NULL,
     answer TEXT NOT NULL,
     status TEXT NOT NULL
   );
   CREATE INDEX chats_created_at ON chats (created_at);
   CREATE INDEX chats_conversation ON chats (conversation_id, created_at);`,
  `CREATE TABLE knowledge_files (
     id INTEGER PRIMARY KEY,
     name TEXT NOT NULL,
     size INTEGER NOT NULL,
     status TEXT NOT NULL,
     enabled INTEGER NOT NULL DEFAULT 1,
     model TEXT NOT NULL,
     error TEXT,
     created_at INTEGER NOT NULL
   );
   CREATE TABLE knowledge_chunks (
     id INTEGER PRIMARY KEY,
     file_id INTEGER NOT NULL REFERENCES knowledge_files (id) ON DELETE CASCADE,
     idx INTEGER NOT NULL,
     text TEXT NOT NULL,
     embedding BLOB
   );
   CREATE INDEX knowledge_chunks_file ON knowledge_chunks (file_id, idx);`,
  `ALTER TABLE chats ADD COLUMN sources TEXT;`,
  `ALTER TABLE chats ADD COLUMN visitor_id TEXT;
   CREATE INDEX chats_visitor ON chats (visitor_id, created_at);`,
  `ALTER TABLE chats ADD COLUMN prompt_tokens INTEGER;
   ALTER TABLE chats ADD COLUMN output_tokens INTEGER;
   ALTER TABLE chats ADD COLUMN cached_tokens INTEGER;`,
  `ALTER TABLE knowledge_files ADD COLUMN text TEXT;
   ALTER TABLE knowledge_files ADD COLUMN chunking TEXT NOT NULL DEFAULT 'w600';
   ALTER TABLE knowledge_files ADD COLUMN system INTEGER NOT NULL DEFAULT 0;`,
]

const conn = shared('db', () => ({ db: null as Database.Database | null }))

export function getDb(): Database.Database {
  if (conn.db) return conn.db
  mkdirSync(DATA_DIR, { recursive: true })
  const db = new Database(join(DATA_DIR, 'stackleo.db'))
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')

  const version = db.pragma('user_version', { simple: true }) as number
  for (let v = version; v < MIGRATIONS.length; v++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[v])
      db.pragma(`user_version = ${v + 1}`)
    })()
  }

  conn.db = db
  return db
}

// A random per-install value, so hashes stored here can't be matched against other data
export function secretSalt(): string {
  const conn = getDb()
  const row = conn.prepare('SELECT value FROM meta WHERE key = ?').get('salt') as { value: string } | undefined
  if (row) return row.value
  const salt = randomBytes(32).toString('hex')
  conn.prepare('INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)').run('salt', salt)
  return (conn.prepare('SELECT value FROM meta WHERE key = ?').get('salt') as { value: string }).value
}
