import React from 'react';
import { Sparkles, Users, Lock, Shield, Dices, RefreshCw, Database, Share2, Edit3 } from 'lucide-react';

export default function Header({
  roomState,
  currentUser,
  onClaimRandom,
  onManualReveal,
  onResetGame,
  onOpenFirebaseModal,
  onCopyLink,
  onEditName
}) {
  const isHost = currentUser?.isHost;
  const userHasClaimed = currentUser?.claimedCardIndex !== null;

  return (
    <header className="header glass-panel">
      <div className="logo-area">
        <div className="logo-icon">
          <Sparkles size={24} />
        </div>
        <div className="logo-text">
          <h1>Token Select</h1>
          <p>10-User Random Selector (Tokens 3 - 12)</p>
        </div>
      </div>

      <div className="stats-group">
        <div className="stat-badge highlight">
          <Users size={16} />
          <span>Connected: <strong>{roomState?.connectedCount || 0} / {roomState?.totalTokens || 10}</strong></span>
        </div>

        <div className="stat-badge">
          <Lock size={16} />
          <span>Claimed: <strong>{roomState?.claimedCount || 0} / {roomState?.totalTokens || 10}</strong></span>
        </div>
      </div>

      <div className="header-actions">
        {!userHasClaimed && !roomState?.revealed && (
          <button className="btn btn-primary" onClick={onClaimRandom}>
            <Dices size={18} />
            Pick Random Token
          </button>
        )}

        <button className="btn btn-secondary" onClick={onCopyLink} title="Copy Shareable Room Link">
          <Share2 size={16} />
        </button>

        {isHost && (
          <>
            {!roomState?.revealed && (
              <button className="btn btn-gold" onClick={onManualReveal}>
                <Lock size={18} />
                Manual Reveal
              </button>
            )}

            <button className="btn btn-secondary" onClick={onResetGame} title="Reset Round">
              <RefreshCw size={18} />
              Reset Round
            </button>

            <button className="btn btn-secondary" onClick={onOpenFirebaseModal} title="Cloud DB Settings">
              <Database size={16} />
            </button>

            <div className="stat-badge highlight" style={{ borderColor: 'rgba(245, 158, 11, 0.5)', color: '#f59e0b' }}>
              <Shield size={14} />
              <span>Host</span>
            </div>
          </>
        )}

        {currentUser?.nickname && (
          <button
            className="stat-badge"
            onClick={onEditName}
            title="Click to edit nickname"
            style={{ background: 'rgba(255, 255, 255, 0.08)', cursor: 'pointer', border: '1px solid var(--border-color)' }}
          >
            <span
              className="user-avatar-dot"
              style={{ backgroundColor: currentUser.avatarColor || '#6366f1' }}
            />
            <strong>{currentUser.nickname}</strong>
            <Edit3 size={12} style={{ opacity: 0.6, marginLeft: '0.2rem' }} />
          </button>
        )}
      </div>
    </header>
  );
}
