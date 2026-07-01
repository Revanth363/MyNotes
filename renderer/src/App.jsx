import React, { useState, useEffect, useRef } from 'react';
import NoteList from './components/NoteList.jsx';
import Editor from './components/Editor.jsx';
import SearchBar from './components/SearchBar.jsx';
import HiddenPinModal from './components/HiddenPinModal.jsx';
import HiddenTrash from './components/HiddenTrash.jsx';
import Settings from './components/Settings.jsx';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.js';
import { FiPlus, FiTrash2, FiStar } from 'react-icons/fi';

const api = window.mynotes;

export default function App() {
  const [notes, setNotes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState('all');

  const [inHiddenWorkspace, setInHiddenWorkspace] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const listRef = useRef(null);
  const scope = inHiddenWorkspace ? 'hidden' : 'normal';
  const selectedNote = notes.find((n) => n.id === selectedId) || null;

  useEffect(() => {
    (async () => {
      const list = await api.notes.list({});
      setNotes(list);
      const lastId = await api.settings.getLastOpenedNote();
      if (lastId && list.some((n) => n.id === lastId)) {
        setSelectedId(lastId);
      } else if (list.length > 0) {
        setSelectedId(list[0].id);
      }
    })();
  }, []);

  useEffect(() => {
    document.title = inHiddenWorkspace ? 'hidden workspace' : 'MyNotes';
  }, [inHiddenWorkspace]);

  function selectNote(id) {
    setSelectedId(id);
    api.settings.setLastOpenedNote(id);
  }

  async function loadNormalNotes() {
    const list = await api.notes.list({});
    setNotes(list);
    return list;
  }

  async function handleNewNote() {
    const note = inHiddenWorkspace
      ? await api.hidden.createNote('')
      : await api.notes.create('');
    setNotes((prev) => [note, ...prev]);
    selectNote(note.id);
  }

  async function handleSaveNote(id, content, cursorPos, scrollPos) {
    const updated = inHiddenWorkspace
      ? await api.hidden.updateNote(id, content, cursorPos, scrollPos)
      : await api.notes.update(id, content, cursorPos, scrollPos);
    setNotes((prev) =>
      [updated, ...prev.filter((n) => n.id !== id)]
        .sort((a, b) => b.modified_at - a.modified_at)
    );
  }

  async function handleDeleteNote(id) {
    if (inHiddenWorkspace) {
      await api.hidden.deleteNote(id);
    } else {
      await api.notes.delete(id);
    }

    if (inHiddenWorkspace) {
      const remaining = notes.filter((n) => n.id !== id);
      setNotes(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      return;
    }

    const remaining = await loadNormalNotes();
    setSelectedId(remaining[0]?.id ?? null);
  }

  async function handleToggleFavorite(id) {
    const updated = inHiddenWorkspace
      ? await api.hidden.toggleFavorite(id)
      : await api.notes.toggleFavorite(id);
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
  }

  async function handlePinSubmit(pin) {
    const result = await api.hidden.load(pin);
    if (!result.success) return false;
    setNotes(result.notes);
    setInHiddenWorkspace(true);
    setShowPinModal(false);
    setSelectedId(result.notes[0]?.id ?? null);
    return true;
  }

  async function closeHiddenWorkspace() {
    setInHiddenWorkspace(false);
    setShowTrash(false);
    const list = await api.notes.list({});
    setNotes(list);
    setSelectedId(list[0]?.id ?? null);
  }

  async function refreshHiddenNotes() {
    const list = await api.hidden.list();
    setNotes(list);
  }

  function handleToggleHidden() {
    if (inHiddenWorkspace) {
      closeHiddenWorkspace();
    } else {
      setShowPinModal(true);
    }
  }

  useKeyboardShortcuts({
    onNewNote: handleNewNote,
    onFocusList: () => listRef.current?.focus(),
    onToggleFavorite: () => selectedId && handleToggleFavorite(selectedId),
    onOpenSearch: () => document.getElementById('global-search-input')?.focus(),
    onToggleHidden: handleToggleHidden,
    onEscape: closeHiddenWorkspace,
    onOpenTrash: () => setShowTrash(true),
    onDeleteNote: () => selectedId && handleDeleteNote(selectedId),
    inHiddenWorkspace,
  });

  return (
    <div className="app-shell">
      {/* Left side: Full height sidebar / Note list */}
      <NoteList
        notes={notes}
        selectedId={selectedId}
        onSelect={selectNote}
        listRef={listRef}
        filter={filter}
        onFilterChange={setFilter}
        onNewNote={handleNewNote}
        onOpenSettings={() => setShowSettings(true)}
        inHiddenWorkspace={inHiddenWorkspace}
      />

      {/* Right side: Header Actions + Editor */}
      <div className="main-container">
        <header className="app-header">
          <div className="app-header-left">
            <button className="primary" onClick={handleNewNote}>
              <FiPlus />
              <span>New Note</span>
              {/* <span className="shortcut-hint"></span> */}
            </button>
            <button className="danger" onClick={() => selectedId && handleDeleteNote(selectedId)}>
              <FiTrash2 />
              <span>Delete</span>
            </button>
            <button onClick={() => selectedId && handleToggleFavorite(selectedId)}>
              {selectedNote?.is_favorite ? (
                <FiStar style={{ fill: 'var(--gold)', color: 'var(--gold)' }} />
              ) : (
                <FiStar />
              )}
              <span>{selectedNote?.is_favorite ? 'Unfavourite' : 'Favourite'}</span>
              {/* <span className="shortcut-hint"></span> */}
            </button>
          </div>

          <div className="app-header-right">
            <SearchBar api={api} scope={scope} onSelectResult={selectNote} />
          </div>
        </header>

        <Editor
          note={selectedNote}
          onSave={handleSaveNote}
          api={api}
        />
      </div>

      {showPinModal && (
        <HiddenPinModal
          onSubmit={handlePinSubmit}
          onCancel={() => setShowPinModal(false)}
        />
      )}

      {showTrash && inHiddenWorkspace && (
        <HiddenTrash
          api={api}
          onClose={() => setShowTrash(false)}
          onRestored={refreshHiddenNotes}
        />
      )}

      {showSettings && (
        <Settings api={api} onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}