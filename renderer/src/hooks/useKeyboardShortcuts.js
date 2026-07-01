// renderer/src/hooks/useKeyboardShortcuts.js
// Single place where every keyboard shortcut in the app is wired up.
// Keeping this centralized means App.jsx stays readable and no component
// has to guess what shortcuts exist elsewhere.

import { useEffect } from 'react';

export function useKeyboardShortcuts({
  onNewNote,
  onFocusList,
  onToggleFavorite,
  onOpenSearch,
  onToggleHidden,
  onEscape,
  onOpenTrash,
  onDeleteNote,
  inHiddenWorkspace,
}) {
  useEffect(() => {
    function handleKeyDown(e) {
      const ctrl = e.ctrlKey || e.metaKey;

      // Ctrl+N — new note
      if (ctrl && !e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onNewNote?.();
        return;
      }

      // Ctrl+R — focus the note list
      if (ctrl && !e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        onFocusList?.();
        return;
      }

      // Ctrl+Shift+F — toggle favourite
      if (ctrl && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        onToggleFavorite?.();
        return;
      }

      // Ctrl+Shift+S — open search
      if (ctrl && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onOpenSearch?.();
        return;
      }

      // Ctrl+Shift+H — toggle hidden workspace (open with PIN, or close if already open)
      if (ctrl && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        onToggleHidden?.();
        return;
      }

      // Ctrl+Shift+T — open hidden trash, only works while inside hidden workspace
      if (ctrl && e.shiftKey && e.key.toLowerCase() === 't') {
        if (inHiddenWorkspace) {
          e.preventDefault();
          onOpenTrash?.();
        }
        return;
      }

      // Delete — delete the selected note, but only when NOT typing in the editor textarea
      if (e.key === 'Delete') {
        const tag = document.activeElement?.tagName?.toLowerCase();
        if (tag !== 'textarea' && tag !== 'input') {
          e.preventDefault();
          onDeleteNote?.();
          return;
        }
      }

      // Esc — exit hidden workspace (no-op if not in it)
      if (e.key === 'Escape' && inHiddenWorkspace) {
        e.preventDefault();
        onEscape?.();
        return;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    onNewNote,
    onFocusList,
    onToggleFavorite,
    onOpenSearch,
    onToggleHidden,
    onEscape,
    onOpenTrash,
    onDeleteNote,
    inHiddenWorkspace,
  ]);
}