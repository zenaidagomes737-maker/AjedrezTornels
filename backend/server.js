const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const session = require('express-session');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Configure CORS for dev/prod: allow localhost, 127.0.0.1 and LAN IPs on 5001
// On Render, FRONTEND_URL may be provided as a host (no scheme). Normalize to https://host
const normalizeOrigin = (val) => {
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
};

const defaultFrontend = normalizeOrigin(process.env.FRONTEND_URL) || "http://localhost:5001";
const allowedOrigins = [
  defaultFrontend,
  "http://localhost:5001",
  "http://127.0.0.1:5001"
];

const corsOptions = {
  origin: function (origin, callback) {
    // Allow non-browser requests (like curl) where origin is undefined
    if (!origin) return callback(null, true);
    const isAllowedExplicit = allowedOrigins.includes(origin);
    const isAllowedLan = /^http:\/\/192\.168\.[0-9.]+:5001$/.test(origin) || /^http:\/\/10\.[0-9.]+:5001$/.test(origin) || /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.[0-9.]+:5001$/.test(origin);
    if (isAllowedExplicit || isAllowedLan) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ["GET", "POST", "OPTIONS"],
  credentials: true
};

const io = socketIo(server, {
  cors: corsOptions
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend/dist')));

// Trust proxy for secure cookies behind proxies (Render/Heroku/etc.)
app.set('trust proxy', 1);

// Session configuration (allow cross-site cookies in production)
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Store game rooms, users, tournaments and scheduled games
const gameRooms = new Map();
const users = new Map();
const tournaments = new Map();
const scheduledGames = new Map();
const registeredUsers = new Map(); // Simple in-memory user storage

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // User login (for both Google and guest users)
  socket.on('login', (userData) => {
    const userInfo = {
      username: userData.username || userData.displayName,
      displayName: userData.displayName || userData.username,
      email: userData.email || null,
      photo: userData.photo || null,
      provider: userData.provider || 'guest',
      id: userData.id || socket.id,
      socket
    };
    
    users.set(socket.id, userInfo);
    socket.emit('loginSuccess', userInfo);
    io.emit('userList', Array.from(users.values()).map(u => ({
      username: u.username,
      displayName: u.displayName,
      photo: u.photo,
      provider: u.provider
    })));
    console.log(`User ${userInfo.displayName} logged in via ${userInfo.provider}`);
  });
  
  // Create game room with advanced options
  socket.on('createRoom', (roomConfig = {}) => {
    const roomId = generateRoomId();
    const {
      gameMode = 'classical', // classical, rapid, blitz, bullet, custom
      timeControl = { minutes: 10, increment: 0 }, // tiempo base + incremento
      scheduledDate = null, // fecha programada (opcional)
      isPrivate = false,
      allowSpectators = true,
      tournamentId = null
    } = roomConfig;
    
    gameRooms.set(roomId, {
      id: roomId,
      creator: socket.id,
      players: [socket.id],
      spectators: [],
      board: getInitialBoard(),
      currentPlayer: 'white',
      gameStarted: false,
      gameMode,
      timeControl,
      scheduledDate,
      isPrivate,
      allowSpectators,
      tournamentId,
      timeLeft: {
        white: timeControl.minutes * 60,
        black: timeControl.minutes * 60
      },
      gameTimer: null,
      createdAt: new Date().toISOString(),
      status: scheduledDate ? 'scheduled' : 'waiting'
    });
    
    socket.join(roomId);
    socket.emit('roomCreated', { 
      roomId, 
      roomConfig: {
        gameMode,
        timeControl,
        scheduledDate,
        isPrivate,
        allowSpectators
      }
    });
    
    // Notificar a todos los clientes sobre la nueva sala disponible si es pública
    if (!isPrivate && !scheduledDate) {
      io.emit('roomsListUpdated');
    }
    
    // Si es una partida programada, programarla
    if (scheduledDate) {
      scheduleGame(roomId, scheduledDate);
    }
    
    console.log(`Room ${roomId} created with mode: ${gameMode}`);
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
  
  // Create tournament
  socket.on('createTournament', (tournamentConfig) => {
    const tournamentId = generateRoomId();
    const {
      name,
      gameMode = 'classical',
      timeControl = { minutes: 10, increment: 0 },
      maxPlayers = 8,
      startDate = null,
      rounds = 'single-elimination' // single-elimination, round-robin, swiss
    } = tournamentConfig;
    
    tournaments.set(tournamentId, {
      id: tournamentId,
      name,
      creator: socket.id,
      gameMode,
      timeControl,
      maxPlayers,
      startDate,
      rounds,
      players: [],
      matches: [],
      currentRound: 0,
      status: 'registration', // registration, in-progress, completed
      createdAt: new Date().toISOString()
    });
    
    socket.emit('tournamentCreated', { tournamentId, tournament: tournaments.get(tournamentId) });
    io.emit('tournamentList', Array.from(tournaments.values()));
    console.log(`Tournament ${tournamentId} created: ${name}`);
  });
  
  // Join tournament
  socket.on('joinTournament', (tournamentId) => {
    const tournament = tournaments.get(tournamentId);
    if (!tournament) {
      socket.emit('error', 'Torneo no encontrado');
      return;
    }
    
    if (tournament.players.length >= tournament.maxPlayers) {
      socket.emit('error', 'Torneo lleno');
      return;
    }
    
    if (tournament.status !== 'registration') {
      socket.emit('error', 'El torneo ya comenzó');
      return;
    }
    
    const user = users.get(socket.id);
    if (!user) {
      socket.emit('error', 'Debes iniciar sesión primero');
      return;
    }
    
    tournament.players.push({
      id: socket.id,
      username: user.username,
      score: 0,
      matches: []
    });
    
    socket.emit('tournamentJoined', { tournamentId });
    io.emit('tournamentUpdated', { tournamentId, tournament });
    console.log(`User ${user.username} joined tournament ${tournamentId}`);
  });
  
  // Generate tournament pairings (manual by creator)
  socket.on('generatePairings', (tournamentId) => {
    const tournament = tournaments.get(tournamentId);
    if (!tournament || tournament.creator !== socket.id) {
      socket.emit('error', 'No tienes permisos para generar emparejamientos');
      return;
    }
    
    if (tournament.players.length < 2) {
      socket.emit('error', 'Se necesitan al menos 2 jugadores');
      return;
    }
    
    const pairings = generateTournamentPairings(tournament);
    tournament.matches = pairings;
    tournament.status = 'in-progress';
    tournament.currentRound = 1;
    
    // Crear salas para cada emparejamiento
    pairings.forEach(pairing => {
      const roomId = generateRoomId();
      gameRooms.set(roomId, {
        id: roomId,
        creator: tournament.creator,
        players: [pairing.player1.id, pairing.player2.id],
        spectators: [],
        board: getInitialBoard(),
        currentPlayer: 'white',
        gameStarted: false,
        gameMode: tournament.gameMode,
        timeControl: tournament.timeControl,
        scheduledDate: null,
        isPrivate: false,
        allowSpectators: true,
        tournamentId: tournamentId,
        timeLeft: {
          white: tournament.timeControl.minutes * 60,
          black: tournament.timeControl.minutes * 60
        },
        gameTimer: null,
        createdAt: new Date().toISOString(),
        status: 'ready'
      });
      
      pairing.roomId = roomId;
      
      // Notificar a los jugadores
      io.to(pairing.player1.id).emit('tournamentMatch', {
        tournamentId,
        roomId,
        opponent: pairing.player2.username,
        color: 'white'
      });
      
      io.to(pairing.player2.id).emit('tournamentMatch', {
        tournamentId,
        roomId,
        opponent: pairing.player1.username,
        color: 'black'
      });
    });
    
    io.emit('tournamentUpdated', { tournamentId, tournament });
    console.log(`Pairings generated for tournament ${tournamentId}`);
  });
  
  // Get available rooms list
  socket.on('getRoomsList', () => {
    const availableRooms = Array.from(gameRooms.values())
      .filter(room => !room.isPrivate && room.players.length < 2 && room.status === 'waiting')
      .map(room => ({
        id: room.id,
        gameMode: room.gameMode,
        timeControl: room.timeControl,
        playersCount: room.players.length,
        creatorUsername: users.get(room.creator)?.displayName || users.get(room.creator)?.username || 'Desconocido',
        createdAt: room.createdAt,
        status: room.status
      }));
    
    socket.emit('roomsList', availableRooms);
    console.log(`Sending ${availableRooms.length} available rooms to client`);
  });
  
  // Get tournaments list
  socket.on('getTournamentsList', () => {
    const tournamentsList = Array.from(tournaments.values())
      .map(tournament => ({
        id: tournament.id,
        name: tournament.name,
        gameMode: tournament.gameMode,
        timeControl: tournament.timeControl,
        playersCount: tournament.players.length,
        maxPlayers: tournament.maxPlayers,
        status: tournament.status,
        creatorUsername: users.get(tournament.creator)?.username || 'Desconocido',
        startDate: tournament.startDate,
        createdAt: tournament.createdAt
      }));
    
    socket.emit('tournamentsList', tournamentsList);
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
          if (room.gameTimer) {
            clearInterval(room.gameTimer);
          }
          gameRooms.delete(roomId);
        } else {
          io.to(roomId).emit('playerLeft');
        }
      }
      
      // Remove from spectators
      if (room.spectators.includes(socket.id)) {
        room.spectators = room.spectators.filter(s => s !== socket.id);
      }
    }
    
    // Clean up tournaments
    for (let [tournamentId, tournament] of tournaments) {
      if (tournament.creator === socket.id && tournament.status === 'registration') {
        tournaments.delete(tournamentId);
        io.emit('tournamentList', Array.from(tournaments.values()));
      }
    }
  });
});

// Authentication Routes
app.post('/auth/register', async (req, res) => {
  try {
    const { email, password, confirmPassword, nickname } = req.body;
    
    // Validaciones
    if (!email || !password || !confirmPassword || !nickname) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }
    
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Las contraseñas no coinciden' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
    }
    
    // Verificar si el email ya existe
    const existingUserByEmail = Array.from(registeredUsers.values()).find(user => user.email === email);
    if (existingUserByEmail) {
      return res.status(400).json({ error: 'Este email ya está registrado' });
    }
    
    // Verificar si el nickname ya existe
    const existingUserByNickname = Array.from(registeredUsers.values()).find(user => user.nickname === nickname);
    if (existingUserByNickname) {
      return res.status(400).json({ error: 'Este nickname ya está en uso' });
    }
    
    // Encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Crear usuario
    const userId = Date.now().toString();
    const newUser = {
      id: userId,
      email,
      password: hashedPassword,
      nickname,
      displayName: nickname,
      createdAt: new Date().toISOString(),
      provider: 'local'
    };
    
    registeredUsers.set(userId, newUser);
    
    // Crear sesión
    req.session.userId = userId;
    
    res.json({
      success: true,
      user: {
        id: userId,
        email,
        nickname,
        displayName: nickname,
        provider: 'local'
      }
    });
    
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }
    
    // Buscar usuario por email
    const user = Array.from(registeredUsers.values()).find(user => user.email === email);
    if (!user) {
      return res.status(400).json({ error: 'Email o contraseña incorrectos' });
    }
    
    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ error: 'Email o contraseña incorrectos' });
    }
    
    // Crear sesión
    req.session.userId = user.id;
    
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        displayName: user.displayName,
        provider: user.provider
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Error cerrando sesión' });
    }
    res.json({ message: 'Sesión cerrada correctamente' });
  });
});

app.get('/auth/user', (req, res) => {
  if (req.session.userId) {
    const user = registeredUsers.get(req.session.userId);
    if (user) {
      res.json({
        id: user.id,
        email: user.email,
        nickname: user.nickname,
        displayName: user.displayName,
        provider: user.provider
      });
    } else {
      res.status(401).json({ error: 'Usuario no encontrado' });
    }
  } else {
    res.status(401).json({ error: 'No autenticado' });
  }
});

app.get('/auth/check-nickname/:nickname', (req, res) => {
  const { nickname } = req.params;
  const exists = Array.from(registeredUsers.values()).some(user => user.nickname === nickname);
  res.json({ available: !exists });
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

// Generar emparejamientos para torneos
function generateTournamentPairings(tournament) {
  const players = [...tournament.players];
  const pairings = [];
  
  // Mezclar jugadores aleatoriamente
  for (let i = players.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [players[i], players[j]] = [players[j], players[i]];
  }
  
  // Crear emparejamientos
  for (let i = 0; i < players.length - 1; i += 2) {
    pairings.push({
      player1: players[i],
      player2: players[i + 1],
      result: null,
      roomId: null
    });
  }
  
  // Si hay número impar de jugadores, el último pasa automáticamente
  if (players.length % 2 === 1) {
    pairings.push({
      player1: players[players.length - 1],
      player2: null, // BYE
      result: 'player1_wins',
      roomId: null
    });
  }
  
  return pairings;
}

// Programar partida para una fecha específica
function scheduleGame(roomId, scheduledDate) {
  const room = gameRooms.get(roomId);
  if (!room) return;
  
  const gameDate = new Date(scheduledDate);
  const now = new Date();
  const timeUntilGame = gameDate.getTime() - now.getTime();
  
  if (timeUntilGame > 0) {
    setTimeout(() => {
      const updatedRoom = gameRooms.get(roomId);
      if (updatedRoom && updatedRoom.players.length === 2) {
        updatedRoom.status = 'ready';
        updatedRoom.gameStarted = true;
        io.to(roomId).emit('scheduledGameStart', {
          roomId,
          message: '¡La partida programada está lista para comenzar!'
        });
      }
    }, timeUntilGame);
    
    scheduledGames.set(roomId, {
      roomId,
      scheduledDate: gameDate,
      notified: false
    });
  }
}

// Obtener configuraciones predefinidas de tiempo
function getTimeControlPresets() {
  return {
    bullet: { minutes: 1, increment: 0, name: 'Bullet (1+0)' },
    blitz: { minutes: 3, increment: 2, name: 'Blitz (3+2)' },
    rapid: { minutes: 10, increment: 0, name: 'Rápido (10+0)' },
    classical: { minutes: 30, increment: 0, name: 'Clásico (30+0)' },
    custom: { minutes: 10, increment: 0, name: 'Personalizado' }
  };
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
  console.log(`🌐 Frontend: http://localhost:${PORT}`);
  console.log(`🔌 Socket.io listo para conexiones`);
});