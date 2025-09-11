const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory data storage
let users = [];
let gameRooms = [];
let tournaments = [];

// User management
app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users/login', (req, res) => {
  const { username } = req.body;
  
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }
  
  // Check if user already exists
  const existingUser = users.find(user => user.username === username);
  if (existingUser) {
    return res.status(400).json({ error: 'Username already taken' });
  }
  
  const user = {
    id: Date.now().toString(),
    username,
    online: true,
    rating: 1200
  };
  
  users.push(user);
  res.json(user);
});

// Game room management
app.get('/api/rooms', (req, res) => {
  res.json(gameRooms);
});

app.post('/api/rooms/create', (req, res) => {
  const { creatorId, gameType } = req.body;
  
  const room = {
    id: Date.now().toString(),
    creatorId,
    gameType: gameType || 'online',
    players: [creatorId],
    status: 'waiting',
    gameState: null,
    createdAt: new Date()
  };
  
  gameRooms.push(room);
  res.json(room);
});

app.post('/api/rooms/:roomId/join', (req, res) => {
  const { roomId } = req.params;
  const { playerId } = req.body;
  
  const room = gameRooms.find(r => r.id === roomId);
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  
  if (room.players.length >= 2) {
    return res.status(400).json({ error: 'Room is full' });
  }
  
  room.players.push(playerId);
  if (room.players.length === 2) {
    room.status = 'playing';
    room.gameState = {
      board: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      currentPlayer: 'white',
      moves: []
    };
  }
  
  res.json(room);
});

// Tournament management
app.get('/api/tournaments', (req, res) => {
  res.json(tournaments);
});

app.post('/api/tournaments/create', (req, res) => {
  const { name, creatorId } = req.body;
  
  const tournament = {
    id: Date.now().toString(),
    name,
    creatorId,
    players: [],
    rounds: [],
    status: 'registration',
    createdAt: new Date()
  };
  
  tournaments.push(tournament);
  res.json(tournament);
});

app.post('/api/tournaments/:tournamentId/register', (req, res) => {
  const { tournamentId } = req.params;
  const { playerId } = req.body;
  
  const tournament = tournaments.find(t => t.id === tournamentId);
  if (!tournament) {
    return res.status(404).json({ error: 'Tournament not found' });
  }
  
  if (!tournament.players.includes(playerId)) {
    tournament.players.push(playerId);
  }
  
  res.json(tournament);
});

// Socket.io for real-time communication
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    console.log(`User ${socket.id} joined room ${roomId}`);
  });
  
  socket.on('make-move', (data) => {
    const { roomId, move, gameState } = data;
    
    // Update game state in memory
    const room = gameRooms.find(r => r.id === roomId);
    if (room) {
      room.gameState = gameState;
      room.gameState.moves.push(move);
    }
    
    // Broadcast move to other players in the room
    socket.to(roomId).emit('move-made', { move, gameState });
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
