// renderer/src/components/SearchBar.jsx
import React, { useState, useEffect } from 'react';
import { FiSearch } from 'react-icons/fi';

export default function SearchBar({ api, scope, onSelectResult }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);

  function handleKeyDown(e) {
    const ctrl = e.ctrlKey || e.metaKey;
    if (!ctrl) return;

    if (!e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      return;
    }

    if (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')) {
      e.preventDefault();
    }
  }

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    let cancelled = false;
    api.search.query(query, scope).then((rows) => {
      if (!cancelled) setResults(rows);
    });
    return () => { cancelled = true; };
  }, [query, scope]);

  function handleSelect(note) {
    onSelectResult(note.id);
    setQuery('');
    setResults([]);
    setOpen(false);
  }

  return (
    <div className="search-bar-wrapper">
      <FiSearch className="search-icon" />
      <input
        id="global-search-input"
        type="search"
        placeholder="Search notes... "
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && results.length > 0 && (
        <div className="search-results-dropdown">
          {results.map((note) => {
            const title = (note.content || '').split('\n')[0].trim() || 'Untitled';
            return (
              <div
                key={note.id}
                className="search-result-item"
                onMouseDown={() => handleSelect(note)}
              >
                {title}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}