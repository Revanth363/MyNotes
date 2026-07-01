// renderer/src/components/HiddenPinModal.jsx
// This modal only ever appears as a direct result of Ctrl+Shift+H.
// Nothing in the regular UI references or hints at this component's existence.

import React, { useState, useRef, useEffect } from 'react';

export default function HiddenPinModal({ onSubmit, onCancel }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      onCancel();
      return;
    }
    if (e.key === 'Enter') {
      submit();
    }
  }

  async function submit() {
    if (pin.length !== 4) return;
    const ok = await onSubmit(pin);
    if (!ok) {
      setError(true);
      setPin('');
      inputRef.current?.focus();
    }
  }

  return (
    <div className="modal-overlay">
      <div className="pin-modal">
        <p className="pin-modal-label">Enter PIN</p>
        <input
          ref={inputRef}
          type="password"
          maxLength={4}
          inputMode="numeric"
          pattern="[0-9]*"
          value={pin}
          onChange={(e) => {
            setError(false);
            setPin(e.target.value.replace(/\D/g, ''));
          }}
          onKeyDown={handleKeyDown}
          className={error ? 'pin-input error' : 'pin-input'}
        />
        {error && <p className="pin-error-text">Incorrect PIN</p>}
      </div>
    </div>
  );
}