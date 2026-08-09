import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RefreshCw, X, Sparkles } from 'lucide-react';

export default function RevealSummaryModal({ cards, isHost, onResetGame, onClose }) {
  useEffect(() => {
    // Fire festive confetti cannon
    const duration = 2.5 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#6366f1', '#06b6d4', '#f59e0b', '#ec4899']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#6366f1', '#06b6d4', '#f59e0b', '#ec4899']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();
  }, []);

  // Sort cards by token value 1 to 12
  const sortedCards = [...cards].sort((a, b) => (a.tokenValue || 0) - (b.tokenValue || 0));

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel" style={{ maxWidth: '650px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="modal-title" style={{ margin: 0 }}>
            <Trophy size={28} color="#f59e0b" />
            <span>All Tokens Unlocked!</span>
          </div>
          <button
            onClick={onClose}
            className="btn btn-secondary"
            style={{ padding: '0.4rem', borderRadius: '50%' }}
          >
            <X size={18} />
          </button>
        </div>

        <p className="modal-desc">
          Here are the final assigned token values (1 to 12) for all participants:
        </p>

        <div className="summary-grid">
          {sortedCards.map((card) => (
            <div key={card.id} className="summary-card">
              <div className="summary-token-num">
                {card.tokenValue}
              </div>
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
                  Token #{card.tokenValue}
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {card.claimedBy ? card.claimedBy.nickname : 'Unclaimed'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '1.75rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>
            View Board
          </button>
          {isHost && (
            <button className="btn btn-gold" onClick={onResetGame}>
              <RefreshCw size={18} />
              Start New Round
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
