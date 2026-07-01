// main/preload.js
// Runs in an isolated context with access to Node + the renderer's window.
// This is the ONLY place that exposes anything to the renderer (window.mynotes.*).
// The renderer itself never gets direct Node, fs, or ipcRenderer access.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mynotes', {
  notes: {
    create: (content) => ipcRenderer.invoke('notes:create', content),
    update: (id, content, cursorPos, scrollPos) =>
      ipcRenderer.invoke('notes:update', { id, content, cursorPos, scrollPos }),
    get: (id) => ipcRenderer.invoke('notes:get', id),
    list: (opts) => ipcRenderer.invoke('notes:list', opts),
    delete: (id) => ipcRenderer.invoke('notes:delete', id),
    toggleFavorite: (id) => ipcRenderer.invoke('notes:toggleFavorite', id),
  },

  images: {
    save: (noteId, fileBuffer, mimeType) =>
      ipcRenderer.invoke('images:save', { noteId, fileBuffer, mimeType }),
    listForNote: (noteId) => ipcRenderer.invoke('images:listForNote', noteId),
  },

  search: {
    query: (query, scope) => ipcRenderer.invoke('search:query', { query, scope }),
  },

  hidden: {
    unlock: (pin) => ipcRenderer.invoke('hidden:unlock', pin),
    load: (pin) => ipcRenderer.invoke('hidden:load', pin),
    list: () => ipcRenderer.invoke('hidden:list'),
    createNote: (content) => ipcRenderer.invoke('hidden:createNote', content),
    updateNote: (id, content, cursorPos, scrollPos) =>
      ipcRenderer.invoke('hidden:updateNote', { id, content, cursorPos, scrollPos }),
    deleteNote: (id) => ipcRenderer.invoke('hidden:deleteNote', id),
    toggleFavorite: (id) => ipcRenderer.invoke('hidden:toggleFavorite', id),
  },

  trash: {
    list: () => ipcRenderer.invoke('trash:list'),
    restore: (id) => ipcRenderer.invoke('trash:restore', id),
    permanentlyDelete: (id) => ipcRenderer.invoke('trash:permanentlyDelete', id),
  },

  settings: {
    hasPinSet: () => ipcRenderer.invoke('settings:hasPinSet'),
    setPin: (pin) => ipcRenderer.invoke('settings:setPin', pin),
    getLastOpenedNote: () => ipcRenderer.invoke('settings:getLastOpenedNote'),
    setLastOpenedNote: (id) => ipcRenderer.invoke('settings:setLastOpenedNote', id),
  },
});