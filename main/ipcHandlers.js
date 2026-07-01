// main/ipcHandlers.js
// Single place where every IPC channel is registered. The renderer never touches
// SQLite, the filesystem, or these modules directly — it only ever calls these
// channel names through preload.js's contextBridge.

const { ipcMain } = require('electron');
const storage = require('./storage');
const search = require('./search');
const settings = require('./settings');
const hidden = require('./hidden');

function registerIpcHandlers() {
  // --- Normal workspace notes ---
  ipcMain.handle('notes:create', (_e, content) => storage.createNote(content));
  ipcMain.handle('notes:update', (_e, { id, content, cursorPos, scrollPos }) =>
    storage.updateNote(id, content, cursorPos, scrollPos)
  );
  ipcMain.handle('notes:get', (_e, id) => storage.getNote(id));
  ipcMain.handle('notes:list', (_e, opts) => storage.listNotes({ ...opts, hidden: false }));
  ipcMain.handle('notes:delete', (_e, id) => storage.deleteNote(id));
  ipcMain.handle('notes:toggleFavorite', (_e, id) => storage.toggleFavorite(id));

  // --- Images ---
  ipcMain.handle('images:save', (_e, { noteId, fileBuffer, mimeType }) =>
    storage.saveImage(noteId, Buffer.from(fileBuffer), mimeType)
  );
  ipcMain.handle('images:listForNote', (_e, noteId) => storage.getImagesForNote(noteId));

  // --- Search (scope is mandatory, enforced here) ---
  ipcMain.handle('search:query', (_e, { query, scope }) => search.search(query, { scope }));

  // --- Hidden workspace ---
  ipcMain.handle('hidden:unlock', (_e, pin) => hidden.unlock(pin));
  ipcMain.handle('hidden:load', (_e, pin) => hidden.loadHiddenWorkspace(pin));
  ipcMain.handle('hidden:list', () => storage.listNotes({ hidden: true }));
  ipcMain.handle('hidden:createNote', (_e, content) => storage.createHiddenNote(content));
  ipcMain.handle('hidden:updateNote', (_e, { id, content, cursorPos, scrollPos }) =>
    storage.updateNote(id, content, cursorPos, scrollPos)
  );
  ipcMain.handle('hidden:deleteNote', (_e, id) => storage.deleteNote(id)); // soft-deletes since is_hidden = 1
  ipcMain.handle('hidden:toggleFavorite', (_e, id) => storage.toggleFavorite(id));

  // --- Hidden trash ---
  ipcMain.handle('trash:list', () => storage.listTrash());
  ipcMain.handle('trash:restore', (_e, id) => storage.restoreFromTrash(id));
  ipcMain.handle('trash:permanentlyDelete', (_e, id) => storage.permanentlyDelete(id));

  // --- Settings ---
  ipcMain.handle('settings:hasPinSet', () => settings.hasPinSet());
  ipcMain.handle('settings:setPin', (_e, pin) => settings.setPin(pin));
  ipcMain.handle('settings:getLastOpenedNote', () => settings.getLastOpenedNote());
  ipcMain.handle('settings:setLastOpenedNote', (_e, id) => settings.setLastOpenedNote(id));
}

module.exports = { registerIpcHandlers };