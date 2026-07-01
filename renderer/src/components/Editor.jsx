import React, { useEffect, useRef, useState } from 'react';
import { useAutosave } from '../hooks/useAutosave.js';

export default function Editor({ note, onSave, api }) {
  const textareaRef = useRef(null);
  const draftsRef = useRef(new Map());
  const activeNoteIdRef = useRef(null);
  const contentRef = useRef('');
  const cursorPosRef = useRef(0);
  const scrollPosRef = useRef(0);
  const [content, setContent] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [scrollPos, setScrollPos] = useState(0);

  function createDraftFromNote(sourceNote) {
    const initialContent = sourceNote.content || '';
    const initialCursorPos = sourceNote.cursor_pos || 0;
    const initialScrollPos = sourceNote.scroll_pos || 0;

    return {
      content: initialContent,
      cursorPos: initialCursorPos,
      scrollPos: initialScrollPos,
      undoStack: [],
      redoStack: [],
      lastSavedContent: initialContent,
      lastSavedCursorPos: initialCursorPos,
      lastSavedScrollPos: initialScrollPos,
    };
  }

  function getDraftForNote(sourceNote) {
    const existing = draftsRef.current.get(sourceNote.id);
    if (existing) return existing;

    const draft = createDraftFromNote(sourceNote);
    draftsRef.current.set(sourceNote.id, draft);
    return draft;
  }

  function syncStateFromDraft(draft) {
    contentRef.current = draft.content;
    cursorPosRef.current = draft.cursorPos;
    scrollPosRef.current = draft.scrollPos;
    setContent(draft.content);
    setCursorPos(draft.cursorPos);
    setScrollPos(draft.scrollPos);
  }

  function restoreSelection(draft) {
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(draft.cursorPos, draft.cursorPos);
      el.scrollTop = draft.scrollPos;
    });
  }

  function getActiveDraft() {
    const activeNoteId = activeNoteIdRef.current;
    if (!activeNoteId) return null;
    return draftsRef.current.get(activeNoteId) || null;
  }

  function commitDraft(noteId, draft) {
    if (!draft) return;
    if (
      draft.content === draft.lastSavedContent &&
      draft.cursorPos === draft.lastSavedCursorPos &&
      draft.scrollPos === draft.lastSavedScrollPos
    ) {
      return;
    }

    draft.lastSavedContent = draft.content;
    draft.lastSavedCursorPos = draft.cursorPos;
    draft.lastSavedScrollPos = draft.scrollPos;
    onSave?.(noteId, draft.content, draft.cursorPos, draft.scrollPos);
  }

  function applyContentChange(nextContent, nextCursorPos) {
    const draft = getActiveDraft();
    if (!draft) return;

    if (draft.content === nextContent && draft.cursorPos === nextCursorPos) return;

    draft.undoStack.push({
      content: draft.content,
      cursorPos: draft.cursorPos,
      scrollPos: draft.scrollPos,
    });
    draft.redoStack = [];
    draft.content = nextContent;
    draft.cursorPos = nextCursorPos;

    syncStateFromDraft(draft);
  }

  function applySnapshot(snapshot, nextUndoStack, nextRedoStack) {
    const draft = getActiveDraft();
    if (!draft) return;

    draft.undoStack = nextUndoStack;
    draft.redoStack = nextRedoStack;
    draft.content = snapshot.content;
    draft.cursorPos = snapshot.cursorPos;
    draft.scrollPos = snapshot.scrollPos;

    syncStateFromDraft(draft);
    restoreSelection(draft);
  }

  useEffect(() => {
    if (!note) {
      activeNoteIdRef.current = null;
      contentRef.current = '';
      cursorPosRef.current = 0;
      scrollPosRef.current = 0;
      setContent('');
      setCursorPos(0);
      setScrollPos(0);
      return;
    }

    const previousNoteId = activeNoteIdRef.current;
    if (previousNoteId && previousNoteId !== note.id) {
      const previousDraft = draftsRef.current.get(previousNoteId);
      commitDraft(previousNoteId, previousDraft);
    }

    activeNoteIdRef.current = note.id;
    const draft = getDraftForNote(note);
    syncStateFromDraft(draft);
    restoreSelection(draft);
  }, [note?.id]);

  useAutosave(content, cursorPos, scrollPos, (c, cp, sp) => {
    const activeNoteId = activeNoteIdRef.current;
    if (!activeNoteId) return;

    const draft = draftsRef.current.get(activeNoteId);
    if (!draft) return;

    draft.content = c;
    draft.cursorPos = cp;
    draft.scrollPos = sp;
    commitDraft(activeNoteId, draft);
  });

  function handleChange(e) {
    applyContentChange(e.target.value, e.target.selectionStart);
  }

  function handleSelect(e) {
    const draft = getActiveDraft();
    if (!draft) return;

    draft.cursorPos = e.target.selectionStart;
    contentRef.current = draft.content;
    cursorPosRef.current = draft.cursorPos;
    scrollPosRef.current = draft.scrollPos;
    setCursorPos(draft.cursorPos);
  }

  function handleScroll(e) {
    const draft = getActiveDraft();
    if (!draft) return;

    draft.scrollPos = e.target.scrollTop;
    scrollPosRef.current = draft.scrollPos;
    setScrollPos(draft.scrollPos);
  }

  function handleKeyDown(e) {
    const ctrl = e.ctrlKey || e.metaKey;
    if (!ctrl) return;

    if (!e.shiftKey && e.key.toLowerCase() === 'z') {
      const draft = getActiveDraft();
      if (!draft || draft.undoStack.length === 0) return;

      e.preventDefault();
      const previousSnapshot = draft.undoStack[draft.undoStack.length - 1];
      const nextRedoStack = draft.redoStack.concat({
        content: draft.content,
        cursorPos: draft.cursorPos,
        scrollPos: draft.scrollPos,
      });
      const nextUndoStack = draft.undoStack.slice(0, -1);
      applySnapshot(previousSnapshot, nextUndoStack, nextRedoStack);
      return;
    }

    if (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')) {
      const draft = getActiveDraft();
      if (!draft || draft.redoStack.length === 0) return;

      e.preventDefault();
      const nextSnapshot = draft.redoStack[draft.redoStack.length - 1];
      const nextUndoStack = draft.undoStack.concat({
        content: draft.content,
        cursorPos: draft.cursorPos,
        scrollPos: draft.scrollPos,
      });
      const nextRedoStack = draft.redoStack.slice(0, -1);
      applySnapshot(nextSnapshot, nextUndoStack, nextRedoStack);
    }
  }

  async function handlePaste(e) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type === 'image/png' || item.type === 'image/jpeg') {
        e.preventDefault();
        const file = item.getAsFile();
        const buffer = await file.arrayBuffer();
        const saved = await api.images.save(
          note.id, Array.from(new Uint8Array(buffer)), item.type
        );
        const token = `[image:${saved.id}]`;
        const el = textareaRef.current;
        const pos = el.selectionStart;
        const newContent = content.slice(0, pos) + token + content.slice(pos);
        applyContentChange(newContent, pos + token.length);
        return;
      }
    }
  }

  if (!note) {
    return (
      <div className="editor-panel empty-state">
        <p>Select a note or press Ctrl+N to create one</p>
      </div>
    );
  }

  return (
    <div className="editor-panel">
      <textarea
        ref={textareaRef}
        className="editor-textarea"
        value={content}
        onChange={handleChange}
        onSelect={handleSelect}
        onScroll={handleScroll}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        placeholder="Start typing..."
      />
    </div>
  );
}