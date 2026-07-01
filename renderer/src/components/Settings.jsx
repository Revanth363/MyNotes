// renderer/src/components/Settings.jsx
import React, { useState } from 'react';
import { FiX } from 'react-icons/fi';

export default function Settings({ api, onClose }) {
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [message, setMessage] = useState('');

  async function handleSetPin() {
    if (newPin.length !== 4 || confirmPin.length !== 4) {
      setMessage('PIN must be exactly 4 digits');
      return;
    }
    if (newPin !== confirmPin) {
      setMessage('PINs do not match');
      return;
    }
    await api.settings.setPin(newPin);
    setMessage('PIN updated');
    setNewPin('');
    setConfirmPin('');
  }

  return (
    <div className="modal-overlay">
      <div className="settings-panel">
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="settings-close-btn" onClick={onClose} aria-label="Close">
            <FiX />
          </button>
        </div>

        <section>
          <h3>Change Quick PIN</h3>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            placeholder="New PIN"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
          />
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            placeholder="Confirm PIN"
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
          />
          <button className="primary" onClick={handleSetPin}>
            Save PIN
          </button>
          {message && <p className="settings-message">{message}</p>}
        </section>
      </div>
    </div>
  );
}