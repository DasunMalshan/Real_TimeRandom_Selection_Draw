import React, { useState } from 'react';
import { User, Sparkles, Check, X } from 'lucide-react';

export default function EditNameModal({ currentNickname, onSave, onClose }) {
  const [nickname, setNickname] = useState(currentNickname || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed) {
      onSave(trimmed);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxWidth: '420px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="modal-title" style={{ margin: 0 }}>
            <User size={24} color="#6366f1" />
            <span>Rename Username</span>
          </div>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <p className="modal-desc">
          Update your displayed username. If you have claimed a token card, your name will update across all screens globally.
        </p>

        <form onSubmit={handleSubmit}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>
            New Username
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. Dasun, Alex..."
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={20}
            autoFocus
            required
          />

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={18} />
              Save Name
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
