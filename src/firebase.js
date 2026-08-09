// Synchronization Engine configured for 10 Tokens (Numbers 3 to 12)

const DEFAULT_CLOUD_DB = "https://token-select-live-default-rtdb.firebaseio.com";
let activeCloudUrl = DEFAULT_CLOUD_DB;

const localListeners = new Set();
const broadcast = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('token_select_sync') : null;

let lastStateString = '';

export function initFirebase(customConfig) {
  if (customConfig && customConfig.databaseURL) {
    activeCloudUrl = customConfig.databaseURL.replace(/\/$/, '');
  } else {
    activeCloudUrl = DEFAULT_CLOUD_DB;
  }
  return activeCloudUrl;
}

// Generate Fisher-Yates shuffled numbers from 3 to 12 (10 tokens total)
export function generateShuffledTokens() {
  const tokens = Array.from({ length: 10 }, (_, i) => i + 3);
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tokens[i], tokens[j]] = [tokens[j], tokens[i]];
  }
  return tokens;
}

export function getInitialRoomData() {
  return {
    totalTokens: 10,
    shuffledTokens: generateShuffledTokens(),
    cards: Array.from({ length: 10 }, (_, i) => ({
      id: i,
      claimedBy: null
    })),
    revealed: false,
    users: {}
  };
}

function getStorageKey(roomId) {
  return `token_select_room_${roomId}_v3_12`;
}

export function getLocalRoomState(roomId) {
  try {
    const raw = localStorage.getItem(getStorageKey(roomId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.cards) && parsed.cards.length === 10 && Array.isArray(parsed.shuffledTokens)) {
        return parsed;
      }
    }
  } catch (e) { }

  const initial = getInitialRoomData();
  saveLocalRoomState(roomId, initial);
  return initial;
}

export function saveLocalRoomState(roomId, state) {
  if (!state || !Array.isArray(state.cards) || state.cards.length !== 10) return;

  try {
    const str = JSON.stringify(state);
    localStorage.setItem(getStorageKey(roomId), str);

    if (str !== lastStateString) {
      lastStateString = str;

      localListeners.forEach((listener) => {
        try {
          listener(roomId, state);
        } catch (e) { }
      });

      if (broadcast) {
        broadcast.postMessage({ roomId, state });
      }
    }
  } catch (e) { }
}

async function publishGlobalState(roomId, state) {
  saveLocalRoomState(roomId, state);
  try {
    const topic = `token_select_room_${roomId}_v3_12`;
    await fetch(`https://ntfy.sh/${topic}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    });
  } catch (e) { }
}

export function subscribeToRoom(config, roomId, callback) {
  const topic = `token_select_room_${roomId}_v3_12`;

  const currentLocal = getLocalRoomState(roomId);
  lastStateString = JSON.stringify(currentLocal);
  callback(currentLocal);

  const localHandler = (rId, state) => {
    if (rId === roomId && state) {
      callback(state);
    }
  };
  localListeners.add(localHandler);

  const handleBroadcast = (event) => {
    if (event.data && event.data.roomId === roomId && event.data.state) {
      const str = JSON.stringify(event.data.state);
      if (str !== lastStateString) {
        lastStateString = str;
        callback(event.data.state);
      }
    }
  };
  if (broadcast) {
    broadcast.addEventListener('message', handleBroadcast);
  }

  let eventSource = null;
  try {
    eventSource = new EventSource(`https://ntfy.sh/${topic}/sse`);
    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload && payload.message) {
          const cloudState = JSON.parse(payload.message);
          if (cloudState && Array.isArray(cloudState.cards) && cloudState.cards.length === 10) {
            const str = JSON.stringify(cloudState);
            if (str !== lastStateString) {
              lastStateString = str;
              saveLocalRoomState(roomId, cloudState);
              callback(cloudState);
            }
          }
        }
      } catch (e) { }
    };
  } catch (e) { }

  return () => {
    localListeners.delete(localHandler);
    if (broadcast) broadcast.removeEventListener('message', handleBroadcast);
    if (eventSource) eventSource.close();
  };
}

export async function claimCardAtomic(config, roomId, cardIndex, user) {
  const roomData = getLocalRoomState(roomId);

  if (roomData.revealed) return { committed: false, reason: 'Revealed' };

  if (roomData.cards[cardIndex] && roomData.cards[cardIndex].claimedBy) {
    return { committed: false, reason: 'Already claimed' };
  }

  const alreadyClaimed = roomData.cards.some(
    (c) => c.claimedBy && c.claimedBy.userId === user.userId
  );
  if (alreadyClaimed) return { committed: false, reason: 'User claimed' };

  roomData.cards[cardIndex].claimedBy = {
    userId: user.userId,
    nickname: user.nickname,
    avatarColor: user.avatarColor
  };

  const claimedCount = roomData.cards.filter((c) => c.claimedBy !== null).length;
  if (claimedCount >= 10) {
    roomData.revealed = true;
  }

  await publishGlobalState(roomId, roomData);
  return { committed: true };
}

export async function updateUserNickname(config, roomId, userId, newNickname) {
  const roomData = getLocalRoomState(roomId);

  if (roomData.users && roomData.users[userId]) {
    roomData.users[userId].nickname = newNickname;
  }

  if (roomData.cards) {
    roomData.cards.forEach((card) => {
      if (card.claimedBy && card.claimedBy.userId === userId) {
        card.claimedBy.nickname = newNickname;
      }
    });
  }

  await publishGlobalState(roomId, roomData);
}

export async function setRoomRevealed(config, roomId) {
  const roomData = getLocalRoomState(roomId);
  roomData.revealed = true;
  await publishGlobalState(roomId, roomData);
}

export async function resetRoomRound(config, roomId) {
  const roomData = getLocalRoomState(roomId);
  const freshData = {
    ...getInitialRoomData(),
    shuffledTokens: generateShuffledTokens(),
    users: roomData.users || {}
  };
  await publishGlobalState(roomId, freshData);
}

export async function registerUserPresence(config, roomId, user) {
  const roomData = getLocalRoomState(roomId);
  if (!roomData.users) roomData.users = {};

  roomData.users[user.userId] = {
    userId: user.userId,
    nickname: user.nickname,
    avatarColor: user.avatarColor,
    joinedAt: Date.now()
  };

  await publishGlobalState(roomId, roomData);
}
