import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import Header from './components/Header.jsx';
import GameBoard from './components/GameBoard.jsx';
import UserJoinModal from './components/UserJoinModal.jsx';
import EditNameModal from './components/EditNameModal.jsx';
import RevealSummaryModal from './components/RevealSummaryModal.jsx';
import FirebaseSettingsModal from './components/FirebaseSettingsModal.jsx';
import {
  initFirebase,
  subscribeToRoom,
  claimCardAtomic,
  setRoomRevealed,
  resetRoomRound,
  registerUserPresence,
  updateUserNickname,
  getLocalRoomState
} from './firebase.js';
import { Sparkles, Lock, Unlock, ShieldAlert, Share2 } from 'lucide-react';

function getOrCreateUserId() {
  let uid = localStorage.getItem('token_select_uid');
  if (!uid) {
    uid = 'user_' + Math.random().toString(36).substring(2, 9);
    localStorage.setItem('token_select_uid', uid);
  }
  return uid;
}

function getSavedNickname() {
  return localStorage.getItem('token_select_nickname') || '';
}

function saveNickname(nickname) {
  localStorage.setItem('token_select_nickname', nickname);
}

function getRoomIdFromHash() {
  const hash = window.location.hash.replace('#', '').trim();
  return hash || 'default-room';
}

export function checkIsHost(nickname) {
  if (!nickname) return false;
  return nickname.trim().toLowerCase() === 'dasun';
}

// Global Confetti Celebration Cannon
function fireCelebrationConfetti() {
  const duration = 3 * 1000;
  const end = Date.now() + duration;

  (function frame() {
    confetti({
      particleCount: 5,
      angle: 60,
      spread: 60,
      origin: { x: 0, y: 0.7 },
      colors: ['#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#10b981']
    });
    confetti({
      particleCount: 5,
      angle: 120,
      spread: 60,
      origin: { x: 1, y: 0.7 },
      colors: ['#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#10b981']
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();
}

export default function App() {
  const [roomId, setRoomId] = useState(getRoomIdFromHash);
  const [db, setDb] = useState(null);
  const [roomState, setRoomState] = useState(null);
  const prevRevealedRef = useRef(false);
  
  const savedName = getSavedNickname();
  const [currentUser, setCurrentUser] = useState(() => ({
    userId: getOrCreateUserId(),
    nickname: savedName,
    claimedCardIndex: null,
    isHost: checkIsHost(savedName),
    avatarColor: '#6366f1'
  }));

  const [joined, setJoined] = useState(() => !!savedName);
  const [showSummary, setShowSummary] = useState(false);
  const [showFirebaseModal, setShowFirebaseModal] = useState(false);
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [customFirebaseConfig, setCustomFirebaseConfig] = useState(null);

  // Initialize Sync engine
  useEffect(() => {
    try {
      const database = initFirebase(customFirebaseConfig);
      setDb(database);
    } catch (err) {
      console.warn('Sync init error:', err);
    }
  }, [customFirebaseConfig]);

  // Subscribe to Room state changes
  useEffect(() => {
    if (!roomId) return;

    const unsubscribe = subscribeToRoom(db, roomId, (data) => {
      if (!data) return;

      // Trigger festive confetti cannon on reveal event!
      if (data.revealed && !prevRevealedRef.current) {
        fireCelebrationConfetti();
      }
      prevRevealedRef.current = !!data.revealed;

      setRoomState(data);

      if (data.cards) {
        const claimedIdx = data.cards.findIndex(
          (c) => c.claimedBy && c.claimedBy.userId === currentUser.userId
        );
        setCurrentUser((prev) => {
          const isHostRole = checkIsHost(prev.nickname);
          if (prev.claimedCardIndex === (claimedIdx !== -1 ? claimedIdx : null) && prev.isHost === isHostRole) {
            return prev;
          }
          return {
            ...prev,
            claimedCardIndex: claimedIdx !== -1 ? claimedIdx : null,
            isHost: isHostRole
          };
        });
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [db, roomId, currentUser.userId]);

  // Listen to room hash changes
  useEffect(() => {
    const handleHashChange = () => {
      setRoomId(getRoomIdFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleJoin = (nickname) => {
    const finalName = nickname || `User ${Object.keys(roomState?.users || {}).length + 1}`;
    saveNickname(finalName);
    
    const isHostRole = checkIsHost(finalName);
    const updatedUser = {
      ...currentUser,
      nickname: finalName,
      isHost: isHostRole
    };
    setCurrentUser(updatedUser);
    setJoined(true);

    registerUserPresence(db, roomId, updatedUser);

    if (isHostRole) {
      showToast(`Welcome Host Dasun! You have administrative reveal and reset controls.`);
    }
  };

  const handleRename = async (newNickname) => {
    saveNickname(newNickname);
    const isHostRole = checkIsHost(newNickname);
    
    const updatedUser = {
      ...currentUser,
      nickname: newNickname,
      isHost: isHostRole
    };
    setCurrentUser(updatedUser);
    setShowEditNameModal(false);

    await updateUserNickname(db, roomId, currentUser.userId, newNickname);
    showToast(`Username updated to "${newNickname}"!`);
  };

  const handleClaimCard = async (cardIndex) => {
    const result = await claimCardAtomic(db, roomId, cardIndex, currentUser);
    if (!result.committed) {
      if (result.reason === 'Already claimed') {
        showToast('This card has already been claimed by another participant!');
      } else if (result.reason === 'User claimed') {
        showToast('You have already selected your single token for this round!');
      }
    } else {
      const freshState = getLocalRoomState(roomId);
      setRoomState(freshState);
      setCurrentUser((prev) => ({ ...prev, claimedCardIndex: cardIndex }));
    }
  };

  const handleClaimRandom = () => {
    if (!roomState || !roomState.cards) return;
    const unclaimedIndices = roomState.cards
      .map((c, idx) => (c.claimedBy === null ? idx : null))
      .filter((idx) => idx !== null);

    if (unclaimedIndices.length > 0) {
      const randomIndex = unclaimedIndices[Math.floor(Math.random() * unclaimedIndices.length)];
      handleClaimCard(randomIndex);
    } else {
      showToast('No unclaimed tokens remaining!');
    }
  };

  const handleManualReveal = async () => {
    if (!currentUser.isHost) {
      showToast('Only host Dasun can reveal tokens!');
      return;
    }
    await setRoomRevealed(db, roomId);
    const freshState = getLocalRoomState(roomId);
    setRoomState(freshState);
  };

  const handleResetGame = async () => {
    if (!currentUser.isHost) {
      showToast('Only host Dasun can reset the round!');
      return;
    }
    await resetRoomRound(db, roomId);
    const freshState = getLocalRoomState(roomId);
    setRoomState(freshState);
    setShowSummary(false);
    showToast('Round reset! Tokens 3-12 re-shuffled.');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast('Room link copied to clipboard! Share with your 10 users.');
  };

  const publicCards = (roomState?.cards || []).map((card, index) => ({
    id: card.id,
    claimedBy: card.claimedBy,
    tokenValue: roomState?.revealed ? roomState.shuffledTokens?.[index] : null
  }));

  const connectedCount = Object.keys(roomState?.users || {}).length;
  const claimedCount = (roomState?.cards || []).filter((c) => c.claimedBy !== null).length;
  const isHost = checkIsHost(currentUser.nickname);

  return (
    <div className="app-container">
      {!joined && (
        <UserJoinModal
          defaultNickname={currentUser.nickname || `User ${connectedCount ? connectedCount + 1 : 1}`}
          onJoin={handleJoin}
        />
      )}

      {toastMessage && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 200,
            padding: '0.85rem 1.25rem',
            borderColor: 'rgba(99, 102, 241, 0.5)',
            background: 'rgba(15, 23, 42, 0.95)',
            color: '#a5b4fc',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            fontSize: '0.9rem',
            fontWeight: 600,
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
          }}
        >
          <ShieldAlert size={18} color="#818cf8" />
          <span>{toastMessage}</span>
        </div>
      )}

      <Header
        roomState={{
          connectedCount,
          claimedCount,
          totalTokens: roomState?.totalTokens || 10,
          revealed: roomState?.revealed || false
        }}
        currentUser={{ ...currentUser, isHost }}
        onClaimRandom={handleClaimRandom}
        onManualReveal={handleManualReveal}
        onResetGame={handleResetGame}
        onOpenFirebaseModal={() => setShowFirebaseModal(true)}
        onCopyLink={handleCopyLink}
        onEditName={() => setShowEditNameModal(true)}
      />

      <main className="main-content">
        <div className="status-banner glass-panel">
          <div className="status-info">
            <h2>
              {roomState?.revealed ? (
                <>
                  <Unlock size={22} color="#f59e0b" />
                  Tokens 3 to 12 Unlocked & Revealed Globally!
                </>
              ) : currentUser.claimedCardIndex !== null ? (
                <>
                  <Lock size={22} color="#10b981" />
                  Your Token is Locked & Secret
                </>
              ) : (
                <>
                  <Sparkles size={22} color="#6366f1" />
                  Select Your Mystery Token (Tokens 3 to 12)
                </>
              )}
            </h2>
            <p>
              {roomState?.revealed
                ? 'All token values (3-12) are now unveiled on the cards below!'
                : currentUser.claimedCardIndex !== null
                ? `You claimed Card #${currentUser.claimedCardIndex + 1}. Secret values stay hidden until all 10 select or Host Dasun reveals!`
                : 'Click any available card below or hit "Pick Random Token" to get your secret token (range 3 to 12).'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={handleCopyLink} title="Copy Room Link">
              <Share2 size={16} />
              Share Link
            </button>

            {isHost && !roomState?.revealed && (
              <button className="btn btn-gold" onClick={handleManualReveal}>
                <Unlock size={18} />
                Reveal Tokens Now
              </button>
            )}

            {roomState?.revealed && (
              <button className="btn btn-gold" onClick={() => setShowSummary(true)}>
                View Results Table
              </button>
            )}
          </div>
        </div>

        <GameBoard
          cards={publicCards}
          revealed={roomState?.revealed || false}
          currentUser={currentUser}
          onClaimCard={handleClaimCard}
        />
      </main>

      {showSummary && roomState?.revealed && (
        <RevealSummaryModal
          cards={publicCards}
          isHost={isHost}
          onResetGame={handleResetGame}
          onClose={() => setShowSummary(false)}
        />
      )}

      {showEditNameModal && (
        <EditNameModal
          currentNickname={currentUser.nickname}
          onSave={handleRename}
          onClose={() => setShowEditNameModal(false)}
        />
      )}

      {showFirebaseModal && (
        <FirebaseSettingsModal
          onSave={(config) => {
            setCustomFirebaseConfig(config);
            setShowFirebaseModal(false);
            showToast('Cloud DB configured!');
          }}
          onClose={() => setShowFirebaseModal(false)}
        />
      )}
    </div>
  );
}
