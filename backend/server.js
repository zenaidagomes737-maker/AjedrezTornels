const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Store game rooms and users
const gameRooms = new Map();
const users = new Map();

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // User login
  socket.on('login', (username) => {
    users.set(socket.id, { username, socket });
    socket.emit('loginSuccess', { username });
    io.emit('userList', Array.from(users.values()).map(u => u.username));
    console.log(`User ${username} logged in`);
  });
  
  // Create game room
  socket.on('createRoom', () => {
    const roomId = generateRoomId();
    gameRooms.set(roomId, {
      id: roomId,
      players: [socket.id],
      board: getInitialBoard(),
      currentPlayer: 'white',
      gameStarted: false
    });
    socket.join(roomId);
    socket.emit('roomCreated', { roomId });
    console.log(`Room ${roomId} created`);
  });
  
  // Join game room
  socket.on('joinRoom', (roomId) => {
    const room = gameRooms.get(roomId);
    if (!room) {
      socket.emit('error', 'Room not found');
      return;
    }
    
    if (room.players.length >= 2) {
      socket.emit('error', 'Room is full');
      return;
    }
    
    room.players.push(socket.id);
    socket.join(roomId);
    
    if (room.players.length === 2) {
      room.gameStarted = true;
      io.to(roomId).emit('gameStart', {
        board: room.board,
        currentPlayer: room.currentPlayer
      });
    }
    
    socket.emit('roomJoined', { roomId });
    console.log(`User joined room ${roomId}`);
  });
  
  // Handle chess moves
  socket.on('makeMove', ({ roomId, from, to }) => {
    const room = gameRooms.get(roomId);
    if (!room || !room.gameStarted) {
      socket.emit('error', 'Game not found or not started');
      return;
    }
    
    // Basic move validation (you can expand this)
    const piece = room.board[from.row][from.col];
    if (!piece) {
      socket.emit('error', 'No piece at source position');
      return;
    }
    
    // Make the move
    room.board[to.row][to.col] = piece;
    room.board[from.row][from.col] = null;
    room.currentPlayer = room.currentPlayer === 'white' ? 'black' : 'white';
    
    // Broadcast move to all players in room
    io.to(roomId).emit('moveMade', {
      board: room.board,
      currentPlayer: room.currentPlayer,
      move: { from, to }
    });
  });
  
  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    users.delete(socket.id);
    io.emit('userList', Array.from(users.values()).map(u => u.username));
    
    // Clean up rooms
    for (let [roomId, room] of gameRooms) {
      if (room.players.includes(socket.id)) {
        room.players = room.players.filter(p => p !== socket.id);
        if (room.players.length === 0) {
          gameRooms.delete(roomId);
        } else {
          io.to(roomId).emit('playerLeft');
        }
      }
    }
  });
});

// API Routes
app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working!' });
});

// Serve React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist', 'index.html'));
});

function generateRoomId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function getInitialBoard() {
  return [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
  ];
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
  console.log(`🌐 Frontend: http://localhost:${PORT}`);
  console.log(`🔌 Socket.io listo para conexiones`);
});