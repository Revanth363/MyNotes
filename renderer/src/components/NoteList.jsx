import React from 'react';
import { FiStar, FiSettings } from 'react-icons/fi';

function formatTimestamp(ms) {
  if (!ms) return '';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

function previewLine(content) {
  const lines = (content || '').split('\n');
  const title = lines[0]?.trim() || 'Untitled';
  const preview = lines.slice(1).join(' ').trim().slice(0, 100);
  return { title, preview };
}

export default function NoteList({
  notes, selectedId, onSelect, listRef,
  filter, onFilterChange, onOpenSettings, inHiddenWorkspace,
}) {
  const filtered = filter === 'favorites'
    ? notes.filter((n) => n.is_favorite)
    : notes;
  const title = inHiddenWorkspace ? 'Hidden Notes' : 'Notes';

  return (
    <div className="note-list-panel">

      {/* Sidebar header — title + tabs */}
      <div className="sidebar-header">
        <h2 className="sidebar-title">{title}</h2>
        <div className="note-list-tabs">
          <button
            className={`tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => onFilterChange('all')}
          >
            All Notes
          </button>
          <button
            className={`tab ${filter === 'favorites' ? 'active' : ''}`}
            onClick={() => onFilterChange('favorites')}
          >
            Favorites
          </button>
        </div>
      </div>

      {/* Scrollable note list — notes only */}
      <nav className="note-list" ref={listRef} tabIndex={-1}>
        {filtered.length === 0 && (
          <div className="note-list-empty">No notes yet</div>
        )}
        {filtered.map((note) => {
          const { title, preview } = previewLine(note.content);
          const isSelected = note.id === selectedId;
          return (
            <div
              key={note.id}
              className={`note-list-item ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(note.id)}
            >
              <div className="note-list-item-header">
                <span className="note-title">{title}</span>
                {note.is_favorite ? (
                  <FiStar className="favorite-star" style={{ fill: 'var(--gold)', color: 'var(--gold)' }} />
                ) : null}
              </div>
              {preview && <div className="note-preview">{preview}</div>}
              <div className="note-meta">
                Last modified: {formatTimestamp(note.modified_at)}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Sidebar footer — settings icon only, no New Note */}
      <div className="sidebar-footer">
        <div className="sidebar-footer-icons">
          <button onClick={onOpenSettings} title="Settings" className="settings-btn">
            <FiSettings size={22} />
          </button>
        </div>
      </div>

    </div>
  );
}