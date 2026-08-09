import React from 'react';
import { Lock, CheckCircle2, HelpCircle, UserCheck } from 'lucide-react';

export default function GameBoard({ cards, revealed, currentUser, onClaimCard }) {
  const userHasClaimed = currentUser?.claimedCardIndex !== null;

  return (
    <div className="cards-grid">
      {cards.map((card, index) => {
        const isClaimed = card.claimedBy !== null;
        const isMyClaim = currentUser?.claimedCardIndex === index;
        const canClick = !isClaimed && !userHasClaimed && !revealed;

        let cardClass = 'token-card';
        if (revealed) cardClass += ' revealed';
        if (isClaimed) cardClass += ' claimed';
        if (isMyClaim) cardClass += ' my-claim';

        return (
          <div
            key={card.id}
            className={cardClass}
            onClick={() => canClick && onClaimCard(index)}
            style={{ cursor: canClick ? 'pointer' : 'default' }}
          >
            <div className="card-inner">
              {/* CARD FRONT (Locked / Mystery) */}
              <div className="card-front">
                <div className="card-number-tag">
                  Mystery Card #{index + 1}
                </div>

                <div className="mystery-icon-box">
                  {isMyClaim ? (
                    <UserCheck size={38} color="#10b981" />
                  ) : isClaimed ? (
                    <Lock size={32} color="#f43f5e" />
                  ) : (
                    <HelpCircle size={36} color="#6366f1" />
                  )}
                </div>

                {isMyClaim ? (
                  <div
                    className="card-user-badge"
                    style={{
                      background: 'rgba(16, 185, 129, 0.25)',
                      borderColor: '#10b981',
                      color: '#6ee7b7',
                      fontWeight: 700
                    }}
                  >
                    <CheckCircle2 size={14} color="#10b981" />
                    <span>YOUR SELECTION</span>
                  </div>
                ) : isClaimed ? (
                  <div
                    className="card-user-badge"
                    style={{
                      background: 'rgba(244, 63, 94, 0.15)',
                      borderColor: 'rgba(244, 63, 94, 0.4)'
                    }}
                  >
                    <span
                      className="user-avatar-dot"
                      style={{ backgroundColor: card.claimedBy.avatarColor || '#f43f5e' }}
                    />
                    <span className="user-name-text" style={{ color: '#fda4af', fontWeight: 600 }}>
                      Locked: {card.claimedBy.nickname}
                    </span>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600 }}>
                    {userHasClaimed ? 'Locked' : 'Click to Claim'}
                  </div>
                )}
              </div>

              {/* CARD BACK (Revealed Token Number 1-12) */}
              <div className="card-back">
                <span className="token-label">
                  {isMyClaim ? '★ YOUR TOKEN ★' : 'Token Unlocked'}
                </span>

                <div className="revealed-token-value">
                  {card.tokenValue !== null ? card.tokenValue : '?'}
                </div>

                {card.claimedBy ? (
                  <div
                    className="card-user-badge"
                    style={{
                      background: isMyClaim ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.2)',
                      borderColor: isMyClaim ? '#10b981' : 'rgba(245, 158, 11, 0.4)'
                    }}
                  >
                    <span
                      className="user-avatar-dot"
                      style={{ backgroundColor: card.claimedBy.avatarColor }}
                    />
                    <span className="user-name-text" style={{ color: isMyClaim ? '#6ee7b7' : '#fef08a' }}>
                      {card.claimedBy.nickname}
                    </span>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Unclaimed</div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
