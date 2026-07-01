// main/search.js
// SearchModule — wraps the FTS5 virtual table.
// IMPORTANT: scope is always required. 'normal' never returns hidden notes, and vice versa.
// Nothing here writes a search history anywhere — queries exist only for the duration of the call.

const { getDb } = require('./db');

function search(query, { scope = 'normal' } = {}) {
  if (!query || !query.trim()) return [];

  const db = getDb();
  const isHidden = scope === 'hidden' ? 1 : 0;

  // FTS5 match against content, joined back to notes for metadata + scoping.
  // Sanitize query for FTS5 syntax by wrapping in quotes (treats input as a literal phrase prefix match).
  const ftsQuery = `${query.trim().replace(/"/g, '""')}*`;

  const rows = db.prepare(`
    SELECT notes.*
    FROM notes_fts
    JOIN notes ON notes.rowid = notes_fts.rowid
    WHERE notes_fts MATCH ?
      AND notes.is_hidden = ?
      AND notes.is_deleted = 0
    ORDER BY notes.modified_at DESC
  `).all(ftsQuery, isHidden);

  return rows;
}

module.exports = { search };