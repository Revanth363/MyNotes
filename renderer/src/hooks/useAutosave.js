// renderer/src/hooks/useAutosave.js
// Debounced autosave: saves 750ms after the user stops typing. No Ctrl+S, no save button.

import { useEffect, useRef } from 'react';

const AUTOSAVE_DELAY_MS = 750;

export function useAutosave(content, cursorPos, scrollPos, onSave) {
  const timerRef = useRef(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      onSave?.(content, cursorPos, scrollPos);
    }, AUTOSAVE_DELAY_MS);

    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, cursorPos, scrollPos]);
}