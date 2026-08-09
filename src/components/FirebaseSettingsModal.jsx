import React, { useState } from 'react';
import { Database, Save, X, Info } from 'lucide-react';

export default function FirebaseSettingsModal({ onSave, onClose }) {
  const [dbUrl, setDbUrl] = useState('');
  const [apiKey, setApiKey] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!dbUrl.trim()) return;

    const customConfig = {
      apiKey: apiKey.trim() || 'AIzaSyDemoKeyTokenSelect2026',
      authDomain: 'token-select-custom.firebaseapp.com',
      databaseURL: dbUrl.trim(),
      projectId: 'token-select-custom'
    };

    onSave(customConfig);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxWidth: '520px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="modal-title" style={{ margin: 0 }}>
            <Database size={24} color="#6366f1" />
            <span>Firebase Cloud Settings</span>
          </div>
          <button onClick={onClose} className="btn btn-secondary" style={{ padding: '0.4rem', borderRadius: '50%' }}>
            <X size={18} />
          </button>
        </div>

        <p className="modal-desc">
          To run live across 12 users worldwide on Netlify, paste your free Firebase Realtime Database URL below.
        </p>

        <form onSubmit={handleSubmit}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>
            Firebase Database URL
          </label>
          <input
            type="url"
            className="input-field"
            placeholder="https://your-app-default-rtdb.firebaseio.com"
            value={dbUrl}
            onChange={(e) => setDbUrl(e.target.value)}
            required
          />

          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem', display: 'block' }}>
            API Key (Optional)
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="AIzaSy..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />

          <div
            style={{
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '0.85rem',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              marginBottom: '1.5rem',
              display: 'flex',
              gap: '0.6rem'
            }}
          >
            <Info size={18} color="#818cf8" style={{ flexShrink: 0 }} />
            <div>
              Create a free Firebase project at <strong>console.firebase.google.com</strong>, enable Realtime Database in Test Mode, and paste the URL here!
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={18} />
              Connect Database
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
