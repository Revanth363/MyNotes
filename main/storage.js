// main/storage.js
// StorageModule — the only place that reads/writes the `notes` and `images` tables.
// Every mutation is an explicit transaction (BEGIN/COMMIT), never a bare statement.

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getDb, getImagesDir } = require('./db');

const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function now() {
  return Date.now();
}

function createNote(content = '') {
  const db = getDb();
  const id = uuidv4();
  const ts = now();

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO notes (id, content, created_at, modified_at, is_favorite, is_hidden, is_deleted, cursor_pos, scroll_pos)
      VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0)
    `).run(id, content, ts, ts);
  });
  tx();

  return getNote(id);
}

function createHiddenNote(content = '') {
  const db = getDb();
  const id = uuidv4();
  const ts = now();

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO notes (id, content, created_at, modified_at, is_favorite, is_hidden, is_deleted, cursor_pos, scroll_pos)
      VALUES (?, ?, ?, ?, 0, 1, 0, 0, 0)
    `).run(id, content, ts, ts);
  });
  tx();

  return getNote(id);
}

// Called by the debounced autosave (750ms after last keystroke)
function updateNote(id, content, cursorPos = 0, scrollPos = 0) {
  const db = getDb();
  const ts = now();

  const tx = db.transaction(() => {
    const existing = db.prepare('SELECT content FROM notes WHERE id = ?').get(id);
    const contentChanged = !existing || existing.content !== content;

    if (contentChanged) {
      db.prepare(`
        UPDATE notes
        SET content = ?, modified_at = ?, cursor_pos = ?, scroll_pos = ?
        WHERE id = ?
      `).run(content, ts, cursorPos, scrollPos, id);
    } else {
      db.prepare(`
        UPDATE notes
        SET cursor_pos = ?, scroll_pos = ?
        WHERE id = ?
      `).run(cursorPos, scrollPos, id);
    }
  });
  tx();

  return getNote(id);
}

function getNote(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
}

function listNotes({ hidden = false, favoritesOnly = false } = {}) {
  const db = getDb();
  let query = `
    SELECT * FROM notes
    WHERE is_hidden = ? AND is_deleted = 0
  `;
  const params = [hidden ? 1 : 0];

  if (favoritesOnly) {
    query += ' AND is_favorite = 1';
  }

  query += ' ORDER BY modified_at DESC';

  return db.prepare(query).all(...params);
}

function toggleFavorite(id) {
  const db = getDb();
  const tx = db.transaction(() => {
    const note = db.prepare('SELECT is_favorite FROM notes WHERE id = ?').get(id);
    if (!note) return;
    db.prepare('UPDATE notes SET is_favorite = ? WHERE id = ?').run(note.is_favorite ? 0 : 1, id);
  });
  tx();
  return getNote(id);
}

// Normal notes: hard delete, immediate, no trash.
// Hidden notes: soft delete into hidden trash.
function deleteNote(id) {
  const db = getDb();
  const note = db.prepare('SELECT is_hidden FROM notes WHERE id = ?').get(id);
  if (!note) return;

  const tx = db.transaction(() => {
    if (note.is_hidden) {
      db.prepare('UPDATE notes SET is_deleted = 1, deleted_at = ? WHERE id = ?').run(now(), id);
    } else {
      deleteNoteImages(id);
      db.prepare('DELETE FROM notes WHERE id = ?').run(id);
    }
  });
  tx();
}

function listTrash() {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM notes
    WHERE is_hidden = 1 AND is_deleted = 1
    ORDER BY deleted_at DESC
  `).all();
}

function restoreFromTrash(id) {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare('UPDATE notes SET is_deleted = 0, deleted_at = NULL WHERE id = ?').run(id);
  });
  tx();
  return getNote(id);
}

function permanentlyDelete(id) {
  const db = getDb();
  const tx = db.transaction(() => {
    deleteNoteImages(id);
    db.prepare('DELETE FROM notes WHERE id = ?').run(id);
  });
  tx();
}

// Run on every app startup
function purgeExpiredTrash() {
  const db = getDb();
  const cutoff = now() - TRASH_RETENTION_MS;
  const expired = db.prepare(`
    SELECT id FROM notes WHERE is_hidden = 1 AND is_deleted = 1 AND deleted_at < ?
  `).all(cutoff);

  const tx = db.transaction(() => {
    for (const row of expired) {
      deleteNoteImages(row.id);
      db.prepare('DELETE FROM notes WHERE id = ?').run(row.id);
    }
  });
  tx();

  return expired.length;
}

// --- Images ---
// Stored as files on disk under Images/, DB only holds metadata.

function saveImage(noteId, fileBuffer, mimeType) {
  if (mimeType !== 'image/png' && mimeType !== 'image/jpeg') {
    throw new Error('Unsupported image type: only PNG and JPEG are allowed');
  }

  const db = getDb();
  const id = uuidv4();
  const ext = mimeType === 'image/png' ? 'png' : 'jpg';
  const filename = `${id}.${ext}`;
  const fullPath = path.join(getImagesDir(), filename);

  fs.writeFileSync(fullPath, fileBuffer);

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO images (id, note_id, path, mime_type) VALUES (?, ?, ?, ?)
    `).run(id, noteId, filename, mimeType);
  });
  tx();

  return { id, path: fullPath, mimeType };
}

function getImagesForNote(noteId) {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM images WHERE note_id = ?').all(noteId);
  return rows.map((r) => ({ ...r, fullPath: path.join(getImagesDir(), r.path) }));
}

function deleteNoteImages(noteId) {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM images WHERE note_id = ?').all(noteId);
  for (const row of rows) {
    const fullPath = path.join(getImagesDir(), row.path);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  }
  db.prepare('DELETE FROM images WHERE note_id = ?').run(noteId);
}

module.exports = {
  createNote,
  createHiddenNote,
  updateNote,
  getNote,
  listNotes,
  toggleFavorite,
  deleteNote,
  listTrash,
  restoreFromTrash,
  permanentlyDelete,
  purgeExpiredTrash,
  saveImage,
  getImagesForNote,
};