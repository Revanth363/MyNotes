// main/settings.js
// SettingsModule — simple key/value store backed by the `settings` table.
// PIN is always hashed (bcrypt) before it touches disk. Never store it in plaintext.

const bcrypt = require('bcryptjs');
const { getDb } = require('./db');

const SALT_ROUNDS = 10;

function get(key) {
  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

function set(key, value) {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).run(key, String(value));
  });
  tx();
}

// --- PIN ---

function hasPinSet() {
  return !!get('pin_hash');
}

function setPin(pin) {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('PIN must be exactly 4 digits');
  }
  const hash = bcrypt.hashSync(pin, SALT_ROUNDS);
  set('pin_hash', hash);
}

function verifyPin(pin) {
  const hash = get('pin_hash');
  if (!hash) return false;
  return bcrypt.compareSync(pin, hash);
}

// --- Window state ---

function getWindowState() {
  const width = get('window_width');
  const height = get('window_height');
  return {
    width: width ? parseInt(width, 10) : 1200,
    height: height ? parseInt(height, 10) : 800,
  };
}

function setWindowState({ width, height }) {
  set('window_width', width);
  set('window_height', height);
}

// --- Last opened note ---

function getLastOpenedNote() {
  return get('last_opened_note_id');
}

function setLastOpenedNote(noteId) {
  set('last_opened_note_id', noteId || '');
}

// --- Schema version (read-only here; db.js owns writing it during migrations) ---

function getSchemaVersion() {
  const v = get('schema_version');
  return v ? parseInt(v, 10) : 0;
}

module.exports = {
  get,
  set,
  hasPinSet,
  setPin,
  verifyPin,
  getWindowState,
  setWindowState,
  getLastOpenedNote,
  setLastOpenedNote,
  getSchemaVersion,
};