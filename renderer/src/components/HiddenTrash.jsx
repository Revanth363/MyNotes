// renderer/src/components/HiddenTrash.jsx
// Only ever rendered when the user is already inside the hidden workspace and
// presses Ctrl+Shift+T. Not reachable from the normal workspace, never hinted at.

import React, { useEffect, useState } from 'react';
import { FiX, FiRefreshCw, FiTrash2 } from 'react-icons/fi';

function formatTimestamp(ms) {
  if (!ms) return '';
  return new Date(ms).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function daysRemaining(deletedAt) {
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  const expiresAt = deletedAt + THIRTY_DAYS;
  const msLeft = expiresAt - Date.now();
  return Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
}

export default function HiddenTrash({ api, onClose, onRestored }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    refresh();
  }, []);

  async function refresh() {
    const rows = await api.trash.list();
    setItems(rows);
  }

  async function handleRestore(id) {
    await api.trash.restore(id);
    await refresh();
    onRestored?.();
  }

  async function handlePermanentDelete(id) {
    await api.trash.permanentlyDelete(id);
    await refresh();
  }

  return (
    <div className="modal-overlay">
      <div className="trash-panel">
        <div className="trash-header">
          <h2>Hidden Trash</h2>
          <button className="trash-close-btn" onClick={onClose} aria-label="Close">
            <FiX />
          </button>
        </div>

        {items.length === 0 && <p className="trash-empty">Trash is empty</p>}

        <div className="trash-list">
          {items.map((note) => {
            const title = (note.content || '').split('\n')[0].trim() || 'Untitled';
            return (
              <div key={note.id} className="trash-item">
                <div>
                  <div className="trash-item-title">{title}</div>
                  <div className="trash-item-meta">
                    Deleted: {formatTimestamp(note.deleted_at)} · {daysRemaining(note.deleted_at)} days left
                  </div>
                </div>
                <div className="trash-item-actions">
                  <button onClick={() => handleRestore(note.id)}>
                    <FiRefreshCw /> Restore
                  </button>
                  <button className="danger" onClick={() => handlePermanentDelete(note.id)}>
                    <FiTrash2 /> Delete Forever
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}