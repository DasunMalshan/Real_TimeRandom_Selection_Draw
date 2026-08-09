import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

// Game State
const TOTAL_TOKENS = 12;

function generateShuffledTokens() {
  const tokens = Array.from({ length: TOTAL_TOKENS }, (_, i) => i + 1);
  // Fisher-Yates shuffle
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tokens[i], tokens[j]] = [tokens[j], tokens[i]];
  }
  return tokens;
}

let roomState = {
  totalTokens: TOTAL_TOKENS,
  shuffledTokens: generateShuffledTokens(), // Hidden secret tokens behind cards 0..11
  cards: Array.from({ length: TOTAL_TOKENS }, (_, index) => ({
    id: index,
    claimedBy: null, // { socketId, nickname, avatarColor }
    tokenValue: null // Hidden until revealed
  })),
  users: {}, // socketId -> { socketId, nickname, avatarColor, claimedCardIndex, isHost }
  revealed: false,
  hostSocketId: null
};

// Colors for user avatars
const AVATAR_COLORS = [
  '#FF5733', '#33FF57', '#3357FF', '#F39C12',
  '#9B59B6', '#1ABC9C', '#E74C3C', '#34495E',
  '#E67E22', '#2ECC71', '#3498DB', '#8E44AD'
];

function getRandomColor(usedColors) {
  const available = AVATAR_COLORS.filter(c => !usedColors.includes(c));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function getPublicState() {
  return {
    totalTokens: roomState.totalTokens,
    revealed: roomState.revealed,
    hostSocketId: roomState.hostSocketId,
    connectedCount: Object.keys(roomState.users).length,
    claimedCount: roomState.cards.filter(c => c.claimedBy !== null).length,
    users: Object.values(roomState.users),
    cards: roomState.cards.map((card, index) => ({
      id: card.id,
      claimedBy: card.claimedBy,
      tokenValue: roomState.revealed ? roomState.shuffledTokens[index] : null
    }))
  };
}

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Assign host if first user
  if (!roomState.hostSocketId) {
    roomState.hostSocketId = socket.id;
  }

  // Handle user join
  socket.on('join_room', ({ nickname }) => {
    const usedColors = Object.values(roomState.users).map(u => u.avatarColor);
    const isHost = socket.id === roomState.hostSocketId;
    
    roomState.users[socket.id] = {
      socketId: socket.id,
      nickname: nickname || `User ${Object.keys(roomState.users).length + 1}`,
      avatarColor: getRandomColor(usedColors),
      claimedCardIndex: null,
      isHost: isHost
    };

    io.emit('room_state', getPublicState());
  });

  // Claim a mystery card
  socket.on('claim_card', ({ cardIndex }) => {
    const user = roomState.users[socket.id];
    if (!user) return;

    // Validation: 1 token per user
    if (user.claimedCardIndex !== null) {
      socket.emit('error_msg', 'You have already selected a token!');
      return;
    }

    // Validation: Card not already claimed
    if (cardIndex < 0 || cardIndex >= roomState.totalTokens || roomState.cards[cardIndex].claimedBy !== null) {
      socket.emit('error_msg', 'This token card has already been claimed by another user!');
      return;
    }

    // Assign card
    roomState.cards[cardIndex].claimedBy = {
      socketId: socket.id,
      nickname: user.nickname,
      avatarColor: user.avatarColor
    };
    user.claimedCardIndex = cardIndex;

    // Check if all tokens are claimed
    const claimedCount = roomState.cards.filter(c => c.claimedBy !== null).length;
    if (claimedCount >= roomState.totalTokens) {
      roomState.revealed = true;
    }

    io.emit('room_state', getPublicState());
  });

  // Manual Reveal trigger by host
  socket.on('manual_reveal', () => {
    roomState.revealed = true;
    io.emit('room_state', getPublicState());
  });

  // Claim random card helper
  socket.on('claim_random', () => {
    const user = roomState.users[socket.id];
    if (!user || user.claimedCardIndex !== null) return;

    const availableIndices = roomState.cards
      .map((c, idx) => c.claimedBy === null ? idx : null)
      .filter(idx => idx !== null);

    if (availableIndices.length > 0) {
      const randomIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
      roomState.cards[randomIndex].claimedBy = {
        socketId: socket.id,
        nickname: user.nickname,
        avatarColor: user.avatarColor
      };
      user.claimedCardIndex = randomIndex;

      if (roomState.cards.filter(c => c.claimedBy !== null).length >= roomState.totalTokens) {
        roomState.revealed = true;
      }

      io.emit('room_state', getPublicState());
    }
  });

  // Toggle host mode / assign host
  socket.on('claim_host', () => {
    roomState.hostSocketId = socket.id;
    Object.keys(roomState.users).forEach(id => {
      roomState.users[id].isHost = (id === socket.id);
    });
    io.emit('room_state', getPublicState());
  });

  // Reset Game Round
  socket.on('reset_game', () => {
    roomState.shuffledTokens = generateShuffledTokens();
    roomState.revealed = false;
    roomState.cards = Array.from({ length: TOTAL_TOKENS }, (_, index) => ({
      id: index,
      claimedBy: null,
      tokenValue: null
    }));

    Object.keys(roomState.users).forEach(id => {
      roomState.users[id].claimedCardIndex = null;
    });

    io.emit('room_state', getPublicState());
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    delete roomState.users[socket.id];

    // Reassign host if host left
    if (roomState.hostSocketId === socket.id) {
      const remainingSocketIds = Object.keys(roomState.users);
      roomState.hostSocketId = remainingSocketIds.length > 0 ? remainingSocketIds[0] : null;
      if (roomState.hostSocketId && roomState.users[roomState.hostSocketId]) {
        roomState.users[roomState.hostSocketId].isHost = true;
      }
    }

    io.emit('room_state', getPublicState());
  });
});

// Serve static frontend in production
app.use(express.static(path.join(__dirname, 'dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
