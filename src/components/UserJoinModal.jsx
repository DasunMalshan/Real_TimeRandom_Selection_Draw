import React, { useState } from 'react';
import { User, Sparkles, ArrowRight } from 'lucide-react';

export default function UserJoinModal({ defaultNickname, onJoin }) {
  const [nickname, setNickname] = useState(defaultNickname || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onJoin(nickname.trim() || defaultNickname || 'Anonymous');
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <div className="modal-title">
          <div className="logo-icon" style={{ width: 36, height: 36 }}>
            <Sparkles size={20} />
          </div>
          <span>Join Selection Room</span>
        </div>

        <p className="modal-desc">
          Enter your name to participate in the real-time random token allocation (1-12).
        </p>

        <form onSubmit={handleSubmit}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>
            Your Nickname
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. Alex, Player 1..."
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={20}
            autoFocus
          />

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            Enter Room
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
