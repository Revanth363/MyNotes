// main/hidden.js
// Hidden Workspace gate. This is intentionally a thin module: it doesn't duplicate
// storage/search logic, it just checks the PIN before the renderer is allowed to
// call into hidden-scoped storage/search functions.
//
// Important: the PIN is a UI gate, not encryption. Hidden notes live in the same
// `notes` table as normal notes (is_hidden = 1), nothing about them is cryptographically
// protected. This matches the agreed design — no encryption in v1.

const settings = require('./settings');
const storage = require('./storage');

function unlock(pin) {
  const ok = settings.verifyPin(pin);
  return ok;
}

// Called once on unlock to load the hidden note list in one go.
function loadHiddenWorkspace(pin) {
  if (!unlock(pin)) {
    return { success: false, notes: [] };
  }
  const notes = storage.listNotes({ hidden: true });
  return { success: true, notes };
}

module.exports = { unlock, loadHiddenWorkspace };