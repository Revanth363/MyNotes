// main/db.js
// Owns the raw SQLite connection. No business logic here — just schema + connection.
// Everything else (storage.js, search.js, settings.js) talks to the DB through this module.

const path = require('path');
const fs = require('fs');
const { app } = require('electron');
const Database = require('better-sqlite3');

const CURRENT_SCHEMA_VERSION = 1;

let db = null;

function getDataDir() {
  const dir = app.getPath('userData'); // e.g. %APPDATA%/MyNotes on Windows
  const imagesDir = path.join(dir, 'Images');
  if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });
  return dir;
}

function getImagesDir() {
  return path.join(getDataDir(), 'Images');
}

function init() {
  const dbPath = path.join(getDataDir(), 'mynotes.db');
  db = new Database(dbPath);

  // Safer + faster defaults for a single-user desktop app
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('synchronous = NORMAL');

  createSchema();
  runMigrations();

  return db;
}

function createSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id            TEXT PRIMARY KEY,
      content       TEXT NOT NULL DEFAULT '',
      created_at    INTEGER NOT NULL,
      modified_at   INTEGER NOT NULL,
      is_favorite   INTEGER NOT NULL DEFAULT 0,
      is_hidden     INTEGER NOT NULL DEFAULT 0,
      is_deleted    INTEGER NOT NULL DEFAULT 0,
      deleted_at    INTEGER,
      cursor_pos    INTEGER NOT NULL DEFAULT 0,
      scroll_pos    INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS images (
      id            TEXT PRIMARY KEY,
      note_id       TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
      path          TEXT NOT NULL,
      mime_type     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key           TEXT PRIMARY KEY,
      value         TEXT NOT NULL
    );

    -- Full text search index, mirrors notes.content
    CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
      content,
      content='notes',
      content_rowid='rowid'
    );

    -- Keep notes_fts in sync automatically
    CREATE TRIGGER IF NOT EXISTS notes_ai AFTER INSERT ON notes BEGIN
      INSERT INTO notes_fts(rowid, content) VALUES (new.rowid, new.content);
    END;

    CREATE TRIGGER IF NOT EXISTS notes_ad AFTER DELETE ON notes BEGIN
      INSERT INTO notes_fts(notes_fts, rowid, content) VALUES('delete', old.rowid, old.content);
    END;

    CREATE TRIGGER IF NOT EXISTS notes_au AFTER UPDATE ON notes BEGIN
      INSERT INTO notes_fts(notes_fts, rowid, content) VALUES('delete', old.rowid, old.content);
      INSERT INTO notes_fts(rowid, content) VALUES (new.rowid, new.content);
    END;

    CREATE INDEX IF NOT EXISTS idx_notes_modified ON notes(modified_at DESC);
    CREATE INDEX IF NOT EXISTS idx_notes_hidden ON notes(is_hidden, is_deleted);
    CREATE INDEX IF NOT EXISTS idx_images_note ON images(note_id);
  `);

  // Seed schema_version if this is a fresh database
  const existing = db.prepare('SELECT value FROM settings WHERE key = ?').get('schema_version');
  if (!existing) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run('schema_version', String(CURRENT_SCHEMA_VERSION));
  }
}

function runMigrations() {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('schema_version');
  let version = row ? parseInt(row.value, 10) : 0;

  // Future migrations go here, e.g.:
  // if (version < 2) { db.exec('ALTER TABLE notes ADD COLUMN ...'); version = 2; }

  if (version !== CURRENT_SCHEMA_VERSION) {
    db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(String(CURRENT_SCHEMA_VERSION), 'schema_version');
  }
}

function getDb() {
  if (!db) throw new Error('Database not initialized — call init() first');
  return db;
}

module.exports = { init, getDb, getDataDir, getImagesDir };