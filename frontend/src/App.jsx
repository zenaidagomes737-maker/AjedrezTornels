import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';

const pieces = {
  'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚', 'p': '♟',
  'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔', 'P': '♙'
};

function App() {
  const [socket, setSocket] = useState(null);
  const [username, setUsername] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentView, setCurrentView] = useState('menu');
  const [board, setBoard] = useState(getInitialBoard());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState('white');
  const [roomId, setRoomId] = useState('');
  const [gameStarted, setGameStarted] = useState(false);
  const [message, setMessage] = useState('');
  
  // Nuevas funcionalidades
  const [theme, setTheme] = useState('classic');
  const [gameMode, setGameMode] = useState('local'); // local, ai, online
  const [aiDifficulty, setAiDifficulty] = useState('easy');
  const [moveHistory, setMoveHistory] = useState([]);
  const [capturedPieces, setCapturedPieces] = useState({ white: [], black: [] });
  const [possibleMoves, setPossibleMoves] = useState([]);
  const [showMoveHistory, setShowMoveHistory] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [timeLeft, setTimeLeft] = useState({ white: 300, black: 300 }); // 5 min cada uno
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [gameScore, setGameScore] = useState({ white: 0, black: 0, draws: 0 });
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [lastMove, setLastMove] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [gameStats, setGameStats] = useState({
    totalGames: 0,
    wins: 0,
    losses: 0,
    draws: 0
  });
  
  const timerRef = useRef(null);
  const chatRef = useRef(null);

  // Cronómetro
  useEffect(() => {
    if (isTimerActive && (gameMode === 'ai' || gameMode === 'local' || gameMode === 'online')) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          const newTime = { ...prev };
          if (currentPlayer === 'white') {
            newTime.white = Math.max(0, newTime.white - 1);
          } else {
            newTime.black = Math.max(0, newTime.black - 1);
          }
          
          if (newTime.white === 0 || newTime.black === 0) {
            setIsTimerActive(false);
            const winner = newTime.white === 0 ? 'black' : 'white';
            setMessage(`¡Tiempo agotado! ${winner === 'white' ? 'Blancas' : 'Negras'} ganan`);
            playSound('game-end');
            
            // Bloquear más movimientos
            if (gameMode === 'online') {
              setGameStarted(false);
            }
            
            // Actualizar estadísticas por tiempo agotado
            setGameStats(prev => ({
              ...prev,
              [winner === 'white' ? 'wins' : 'losses']: prev[winner === 'white' ? 'wins' : 'losses'] + 1
            }));
          }
          
          return newTime;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }

    return () => clearInterval(timerRef.current);
  }, [isTimerActive, currentPlayer, gameMode]);

  // Socket.io setup
  useEffect(() => {
    if (isLoggedIn) {
      const newSocket = io();
      setSocket(newSocket);

      newSocket.on('connect', () => {
        console.log('Conectado al servidor');
        newSocket.emit('login', username);
        setMessage('¡Conectado al servidor! 🚀');
      });

      newSocket.on('loginSuccess', () => {
        setMessage('¡Sesión iniciada correctamente! ✨');
        playSound('login');
      });

      newSocket.on('roomCreated', ({ roomId }) => {
        setRoomId(roomId);
        setMessage(`¡Sala creada! 🎉 Código: ${roomId}. Compártelo con tu oponente.`);
        playSound('room-created');
      });

      newSocket.on('gameStart', ({ board, currentPlayer }) => {
        setBoard(board);
        setCurrentPlayer(currentPlayer);
        setGameStarted(true);
        setCurrentView('online');
        setGameMode('online');
        setMessage('¡La partida ha comenzado! ¡Buena suerte! 🏁');
        startTimer();
        playSound('game-start');
      });

      newSocket.on('moveMade', ({ board, currentPlayer, move }) => {
        setBoard(board);
        setCurrentPlayer(currentPlayer);
        
        if (move) {
          const { from, to } = move;
          setLastMove({ from: [from.row, from.col], to: [to.row, to.col] });
          
          // Agregar al historial
          const piece = board[to.row][to.col];
          if (piece) {
            const moveNotation = `${pieces[piece]} ${String.fromCharCode(97 + from.col)}${8 - from.row} → ${String.fromCharCode(97 + to.col)}${8 - to.row}`;
            setMoveHistory(prev => [...prev, moveNotation]);
          }
        }
        
        playSound('move');
        
        // Verificar fin de partida
        setTimeout(() => checkGameEnd(board, currentPlayer), 100);
      });

      newSocket.on('chatMessage', ({ username, message, timestamp }) => {
        setChatMessages(prev => [...prev, { username, message, timestamp }]);
        scrollChatToBottom();
      });

      newSocket.on('playerLeft', () => {
        setMessage('El otro jugador se desconectó. 😔');
        setGameStarted(false);
        setIsTimerActive(false);
        playSound('player-left');
      });

      newSocket.on('error', (error) => {
        setMessage(`❌ Error: ${error}`);
        playSound('error');
      });

      return () => newSocket.close();
    }
  }, [isLoggedIn, username]);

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

  // Efectos de sonido simples
  function playSound(type) {
    if (!soundEnabled) return;
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    switch (type) {
      case 'move':
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.1);
        break;
      case 'capture':
        oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.2);
        break;
      case 'check':
        oscillator.frequency.setValueAtTime(1000, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.3);
        break;
      case 'game-start':
        oscillator.frequency.setValueAtTime(523, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.5);
        break;
      case 'game-end':
        oscillator.frequency.setValueAtTime(330, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 1);
        break;
      default:
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
        gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.1);
    }
  }

  // Calcular movimientos de ataque (para detección de jaque)
  function calculateAttackMoves(row, col, board) {
    const piece = board[row][col];
    if (!piece) return [];
    
    const moves = [];
    const isWhite = piece === piece.toUpperCase();
    
    // Para peones, solo ataques diagonales
    if (piece.toLowerCase() === 'p') {
      const direction = isWhite ? -1 : 1;
      [-1, 1].forEach(dx => {
        const newCol = col + dx;
        const newRow = row + direction;
        if (newCol >= 0 && newCol < 8 && newRow >= 0 && newRow < 8) {
          moves.push([newRow, newCol]);
        }
      });
    } else {
      // Para otras piezas, usa movimientos normales
      return calculatePossibleMoves(row, col, board);
    }
    
    return moves;
  }

  // Calcular movimientos posibles (completo)
  function calculatePossibleMoves(row, col, board) {
    const piece = board[row][col];
    if (!piece) return [];
    
    const moves = [];
    const isWhite = piece === piece.toUpperCase();
    
    // Peón
    if (piece.toLowerCase() === 'p') {
      const direction = isWhite ? -1 : 1;
      const startRow = isWhite ? 6 : 1;
      
      // Mover hacia adelante
      if (row + direction >= 0 && row + direction < 8 && !board[row + direction][col]) {
        moves.push([row + direction, col]);
        
        // Mover dos casillas desde posición inicial
        if (row === startRow && !board[row + 2 * direction][col]) {
          moves.push([row + 2 * direction, col]);
        }
      }
      
      // Capturar en diagonal
      [-1, 1].forEach(dx => {
        const newCol = col + dx;
        if (newCol >= 0 && newCol < 8 && row + direction >= 0 && row + direction < 8) {
          const target = board[row + direction][newCol];
          if (target && (target.toUpperCase() === target) !== isWhite) {
            moves.push([row + direction, newCol]);
          }
        }
      });
    }
    
    // Torre
    else if (piece.toLowerCase() === 'r') {
      const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      directions.forEach(([dx, dy]) => {
        for (let i = 1; i < 8; i++) {
          const newRow = row + dx * i;
          const newCol = col + dy * i;
          if (newRow < 0 || newRow >= 8 || newCol < 0 || newCol >= 8) break;
          
          const target = board[newRow][newCol];
          if (!target) {
            moves.push([newRow, newCol]);
          } else {
            if ((target.toUpperCase() === target) !== isWhite) {
              moves.push([newRow, newCol]);
            }
            break;
          }
        }
      });
    }
    
    // Alfil
    else if (piece.toLowerCase() === 'b') {
      const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      directions.forEach(([dx, dy]) => {
        for (let i = 1; i < 8; i++) {
          const newRow = row + dx * i;
          const newCol = col + dy * i;
          if (newRow < 0 || newRow >= 8 || newCol < 0 || newCol >= 8) break;
          
          const target = board[newRow][newCol];
          if (!target) {
            moves.push([newRow, newCol]);
          } else {
            if ((target.toUpperCase() === target) !== isWhite) {
              moves.push([newRow, newCol]);
            }
            break;
          }
        }
      });
    }
    
    // Caballo
    else if (piece.toLowerCase() === 'n') {
      const knightMoves = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      knightMoves.forEach(([dx, dy]) => {
        const newRow = row + dx;
        const newCol = col + dy;
        if (newRow >= 0 && newRow < 8 && newCol >= 0 && newCol < 8) {
          const target = board[newRow][newCol];
          if (!target || (target.toUpperCase() === target) !== isWhite) {
            moves.push([newRow, newCol]);
          }
        }
      });
    }
    
    // Reina (combina torre y alfil)
    else if (piece.toLowerCase() === 'q') {
      const directions = [
        [0, 1], [0, -1], [1, 0], [-1, 0], // Torre
        [1, 1], [1, -1], [-1, 1], [-1, -1] // Alfil
      ];
      directions.forEach(([dx, dy]) => {
        for (let i = 1; i < 8; i++) {
          const newRow = row + dx * i;
          const newCol = col + dy * i;
          if (newRow < 0 || newRow >= 8 || newCol < 0 || newCol >= 8) break;
          
          const target = board[newRow][newCol];
          if (!target) {
            moves.push([newRow, newCol]);
          } else {
            if ((target.toUpperCase() === target) !== isWhite) {
              moves.push([newRow, newCol]);
            }
            break;
          }
        }
      });
    }
    
    // Rey
    else if (piece.toLowerCase() === 'k') {
      const kingMoves = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1],           [0, 1],
        [1, -1],  [1, 0],  [1, 1]
      ];
      kingMoves.forEach(([dx, dy]) => {
        const newRow = row + dx;
        const newCol = col + dy;
        if (newRow >= 0 && newRow < 8 && newCol >= 0 && newCol < 8) {
          const target = board[newRow][newCol];
          if (!target || (target.toUpperCase() === target) !== isWhite) {
            moves.push([newRow, newCol]);
          }
        }
      });
    }
    
    return moves;
  }

  // IA simple
  function makeAIMove() {
    // Usar movimientos legales para la IA
    const allLegalMoves = getAllPossibleMoves(board, currentPlayer);
    
    if (allLegalMoves.length === 0) return;
    
    let selectedMove;
    
    switch (aiDifficulty) {
      case 'easy':
        selectedMove = allLegalMoves[Math.floor(Math.random() * allLegalMoves.length)];
        break;
      case 'medium':
        // Preferir capturas
        const captures = allLegalMoves.filter(move => 
          board[move.to[0]][move.to[1]] !== null
        );
        selectedMove = captures.length > 0 
          ? captures[Math.floor(Math.random() * captures.length)]
          : allLegalMoves[Math.floor(Math.random() * allLegalMoves.length)];
        break;
      case 'hard':
        // Lógica más avanzada (simplificada)
        const captureValues = { 'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 100 };
        let bestMove = allLegalMoves[0];
        let bestValue = -1;
        
        allLegalMoves.forEach(move => {
          const target = board[move.to[0]][move.to[1]];
          const value = target ? captureValues[target.toLowerCase()] || 0 : 0;
          if (value > bestValue) {
            bestValue = value;
            bestMove = move;
          }
        });
        selectedMove = bestMove;
        break;
      default:
        selectedMove = allLegalMoves[Math.floor(Math.random() * allLegalMoves.length)];
    }
    
    // Hacer el movimiento
    setTimeout(() => {
      const [fromRow, fromCol] = selectedMove.from;
      const [toRow, toCol] = selectedMove.to;
      
      // Capturar pieza si existe
      const capturedPiece = board[toRow][toCol];
      if (capturedPiece) {
        const color = currentPlayer === 'white' ? 'white' : 'black';
        setCapturedPieces(prev => ({
          ...prev,
          [color]: [...prev[color], capturedPiece]
        }));
        playSound('capture');
      } else {
        playSound('move');
      }
      
      // Actualizar board
      const newBoard = [...board];
      newBoard[toRow][toCol] = newBoard[fromRow][fromCol];
      newBoard[fromRow][fromCol] = null;
      setBoard(newBoard);
      
      // Agregar al historial
      const moveNotation = `${pieces[board[fromRow][fromCol]]} ${String.fromCharCode(97 + fromCol)}${8 - fromRow} → ${String.fromCharCode(97 + toCol)}${8 - toRow}`;
      setMoveHistory(prev => [...prev, moveNotation]);
      setLastMove({ from: [fromRow, fromCol], to: [toRow, toCol] });
      
      // Cambiar turno
      setCurrentPlayer('white');

      // Verificar fin de partida por IA
      checkGameEnd(newBoard, 'white');
    }, 1000);
  }

  // Iniciar cronómetro
  function startTimer() {
    setIsTimerActive(true);
  }

  // Scroll chat
  function scrollChatToBottom() {
    setTimeout(() => {
      if (chatRef.current) {
        chatRef.current.scrollTop = chatRef.current.scrollHeight;
      }
    }, 100);
  }

  // Formatear tiempo
  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  // Verificar fin de partida
  function checkGameEnd(board, player) {
    const kingInCheck = isKingInCheck(board, player);
    const possibleMoves = getAllPossibleMoves(board, player);
    
    if (possibleMoves.length === 0) {
      if (kingInCheck) {
        // Jaque mate
        const winner = player === 'white' ? 'black' : 'white';
        setMessage(`¡Jaque mate! ${winner === 'white' ? 'Blancas' : 'Negras'} ganan! 🏆`);
        setGameStats(prev => ({
          ...prev,
          [winner === 'white' ? 'wins' : 'losses']: prev[winner === 'white' ? 'wins' : 'losses'] + 1
        }));
        playSound('game-end');
        setIsTimerActive(false);
      } else {
        // Empate por ahogado
        setMessage(`¡Empate por ahogado! 🤝`);
        setGameStats(prev => ({
          ...prev,
          draws: prev.draws + 1
        }));
        playSound('game-end');
        setIsTimerActive(false);
      }
    } else if (kingInCheck) {
      setMessage(`¡Jaque al rey ${player === 'white' ? 'blanco' : 'negro'}! ⚠️`);
      playSound('check');
    }
  }

  // Verificar si el rey está en jaque
  function isKingInCheck(board, player) {
    const isWhite = player === 'white';
    let kingPos = null;
    
    // Encontrar el rey
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && piece.toLowerCase() === 'k' && (piece.toUpperCase() === piece) === isWhite) {
          kingPos = [row, col];
          break;
        }
      }
    }
    
    if (!kingPos) return false;
    
    // Verificar si alguna pieza enemiga puede atacar al rey
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && (piece.toUpperCase() === piece) !== isWhite) {
          const attackMoves = calculateAttackMoves(row, col, board);
          if (attackMoves.some(([r, c]) => r === kingPos[0] && c === kingPos[1])) {
            return true;
          }
        }
      }
    }
    
    return false;
  }

  // Verificar si un movimiento es legal (no deja al propio rey en jaque)
  function isMoveLegal(board, fromRow, fromCol, toRow, toCol, player) {
    // Simular el movimiento
    const newBoard = board.map(row => [...row]);
    const piece = newBoard[fromRow][fromCol];
    newBoard[toRow][toCol] = piece;
    newBoard[fromRow][fromCol] = null;
    
    // Verificar si el rey queda en jaque después del movimiento
    return !isKingInCheck(newBoard, player);
  }

  // Obtener todos los movimientos legales para un jugador
  function getAllPossibleMoves(board, player) {
    const isWhite = player === 'white';
    const moves = [];
    
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && (piece.toUpperCase() === piece) === isWhite) {
          const pieceMoves = calculatePossibleMoves(row, col, board);
          // Filtrar solo movimientos legales
          const legalMoves = pieceMoves.filter(([toRow, toCol]) => 
            isMoveLegal(board, row, col, toRow, toCol, player)
          );
          moves.push(...legalMoves.map(move => ({ from: [row, col], to: move })));
        }
      }
    }
    
    return moves;
  }

  const handleLogin = () => {
    if (!username.trim()) {
      alert('Por favor ingresa un nombre de usuario');
      return;
    }
    setIsLoggedIn(true);
    playSound('login');
    setMessage(`¡Bienvenido ${username}! 🎉 Elige tu modo de juego favorito.`);
  };

  const handleSquareClick = (row, col) => {
    // No permitir movimientos si es turno de IA o si el juego no está activo
    if (gameMode === 'ai' && currentPlayer === 'black') return;
    if (gameMode === 'online' && !gameStarted) return;

    if (selectedSquare) {
      const [fromRow, fromCol] = selectedSquare;
      
      if (fromRow === row && fromCol === col) {
        setSelectedSquare(null);
        setPossibleMoves([]);
        return;
      }

      const piece = board[fromRow][fromCol];
      if (piece) {
        const isWhitePiece = piece === piece.toUpperCase();
        const isWhiteTurn = currentPlayer === 'white';

        if (isWhitePiece === isWhiteTurn) {
          // Verificar si es un movimiento válido y legal
          const possibleMovesForPiece = calculatePossibleMoves(fromRow, fromCol, board);
          const isPossibleMove = possibleMovesForPiece.some(([r, c]) => r === row && c === col);
          const isValidMove = isPossibleMove && isMoveLegal(board, fromRow, fromCol, row, col, currentPlayer);
          
          if (isValidMove) {
            // Capturar pieza si existe
            const capturedPiece = board[row][col];
            if (capturedPiece) {
              const color = isWhitePiece ? 'white' : 'black';
              setCapturedPieces(prev => ({
                ...prev,
                [color]: [...prev[color], capturedPiece]
              }));
              playSound('capture');
            } else {
              playSound('move');
            }

            // Actualizar tablero
            const newBoard = [...board];
            newBoard[row][col] = newBoard[fromRow][fromCol];
            newBoard[fromRow][fromCol] = null;
            setBoard(newBoard);

            // Agregar al historial
            const moveNotation = `${pieces[piece]} ${String.fromCharCode(97 + fromCol)}${8 - fromRow} → ${String.fromCharCode(97 + col)}${8 - row}`;
            setMoveHistory(prev => [...prev, moveNotation]);
            setLastMove({ from: [fromRow, fromCol], to: [row, col] });

            // Cambiar turno
            const nextPlayer = currentPlayer === 'white' ? 'black' : 'white';
            setCurrentPlayer(nextPlayer);

            // Actualizar estadísticas del juego
            setGameStats(prev => ({
              ...prev,
              totalGames: prev.totalGames + (moveHistory.length === 0 ? 1 : 0)
            }));

            // Iniciar cronómetro si es el primer movimiento
            if (moveHistory.length === 0) {
              startTimer();
            }

            if (gameMode === 'online' && socket && gameStarted) {
              socket.emit('makeMove', {
                roomId,
                from: { row: fromRow, col: fromCol },
                to: { row, col }
              });
            } else if (gameMode === 'ai' && nextPlayer === 'black') {
              // IA juega después de un delay
              setTimeout(makeAIMove, 500);
            }

            // Verificar fin de partida después del movimiento
            setTimeout(() => checkGameEnd(newBoard, nextPlayer), 100);
          }
        }
      }
      setSelectedSquare(null);
      setPossibleMoves([]);
    } else {
      const piece = board[row][col];
      if (piece) {
        const isWhitePiece = piece === piece.toUpperCase();
        const isWhiteTurn = currentPlayer === 'white';

        if (isWhitePiece === isWhiteTurn) {
          setSelectedSquare([row, col]);
          const moves = calculatePossibleMoves(row, col, board);
          setPossibleMoves(moves);
        }
      }
    }
  };

  const resetBoard = () => {
    setBoard(getInitialBoard());
    setSelectedSquare(null);
    setCurrentPlayer('white');
    setMoveHistory([]);
    setCapturedPieces({ white: [], black: [] });
    setPossibleMoves([]);
    setLastMove(null);
    setIsTimerActive(false);
    setTimeLeft({ white: 300, black: 300 });
    clearInterval(timerRef.current);
    setMessage('¡Tablero reiniciado! 🔄 Nueva partida iniciada.');
    playSound('game-start');
  };

  const createRoom = () => {
    if (!isLoggedIn) {
      setMessage('❌ Debes iniciar sesión primero para crear una sala');
      return;
    }
    if (!socket) {
      setMessage('❌ No hay conexión con el servidor. Intenta recargar la página.');
      return;
    }
    socket.emit('createRoom');
    setMessage('🚀 Creando sala...');
  };

  const joinRoom = () => {
    if (!isLoggedIn) {
      setMessage('❌ Debes iniciar sesión primero para unirte a una sala');
      return;
    }
    if (!socket) {
      setMessage('❌ No hay conexión con el servidor. Intenta recargar la página.');
      return;
    }
    const roomCode = prompt('🔗 Ingresa el código de la sala:');
    if (roomCode && roomCode.trim()) {
      socket.emit('joinRoom', roomCode.toUpperCase().trim());
      setRoomId(roomCode.toUpperCase().trim());
      setCurrentView('online');
      setMessage('🤝 Uniéndose a la sala...');
    } else {
      setMessage('❌ Código de sala inválido');
    }
  };

  const sendChatMessage = () => {
    if (chatInput.trim() && socket && gameStarted) {
      socket.emit('chatMessage', {
        roomId,
        username,
        message: chatInput.trim(),
        timestamp: new Date().toLocaleTimeString()
      });
      setChatInput('');
    }
  };

  const startAIGame = (difficulty) => {
    setAiDifficulty(difficulty);
    setGameMode('ai');
    setCurrentView('game');
    resetBoard();
    setMessage(`🤖 Juego contra IA (${difficulty.toUpperCase()}) iniciado! Tú juegas con blancas.`);
    startTimer();
    playSound('game-start');
  };

  const startLocalGame = () => {
    setGameMode('local');
    setCurrentView('game');
    resetBoard();
    setMessage('👥 Juego local iniciado! Los turnos se alternan.');
    startTimer();
    playSound('game-start');
  };

  const renderBoard = () => {
    return (
      <div className={`theme-${theme}`}>
        <div className="grid grid-cols-8 border-4 border-gray-800 shadow-2xl rounded-lg overflow-hidden">
          {board.map((row, rowIndex) =>
            row.map((piece, colIndex) => {
              const isSelected = selectedSquare && selectedSquare[0] === rowIndex && selectedSquare[1] === colIndex;
              const isPossibleMove = possibleMoves.some(([r, c]) => r === rowIndex && c === colIndex);
              const isLastMove = lastMove && ((lastMove.from[0] === rowIndex && lastMove.from[1] === colIndex) || 
                                              (lastMove.to[0] === rowIndex && lastMove.to[1] === colIndex));
              
              return (
                <div
                  key={`${rowIndex}-${colIndex}`}
                  className={`chess-square ${
                    (rowIndex + colIndex) % 2 === 0 ? 'light-square' : 'dark-square'
                  } ${
                    isSelected ? 'selected' : ''
                  } ${
                    isPossibleMove ? 'possible-move' : ''
                  } ${
                    isLastMove ? 'last-move' : ''
                  }`}
                  onClick={() => handleSquareClick(rowIndex, colIndex)}
                >
                  {piece && (
                    <span 
                      className={`chess-piece ${isSelected ? 'move-animation' : ''}`}
                    >
                      {pieces[piece]}
                    </span>
                  )}
                  {/* Coordenadas del tablero */}
                  {colIndex === 0 && (
                    <span className="absolute top-1 left-1 text-xs font-bold opacity-60">
                      {8 - rowIndex}
                    </span>
                  )}
                  {rowIndex === 7 && (
                    <span className="absolute bottom-1 right-1 text-xs font-bold opacity-60">
                      {String.fromCharCode(97 + colIndex)}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        {/* Fondo animado con partículas */}
        <div className="absolute inset-0 opacity-20">
          {[...Array(50)].map((_, i) => (
            <div 
              key={i}
              className="absolute w-2 h-2 bg-white rounded-full animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 3}s`
              }}
            />
          ))}
        </div>
        
        <div className="glass-effect p-8 rounded-3xl shadow-2xl max-w-md w-full floating-card">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold mb-4 neon-text">
              ♟️ Ajedrez Online
            </h1>
            <p className="text-white text-lg opacity-90">
              🚀 La experiencia definitiva de ajedrez online
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm text-white opacity-75">
              <div>🎮 Juego Local</div>
              <div>🤖 IA Avanzada</div>
              <div>🌐 Multijugador</div>
            </div>
          </div>
          
          <div className="space-y-6">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="✨ Tu nombre de maestro"
              className="w-full p-4 bg-white/10 border-2 border-white/30 rounded-xl focus:outline-none focus:ring-4 focus:ring-purple-500 focus:border-transparent text-lg text-white placeholder-white/70 backdrop-blur-md"
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            />
            <button
              onClick={handleLogin}
              className="hologram-button w-full p-4 rounded-xl text-lg font-bold shadow-lg"
            >
              🎯 COMENZAR AVENTURA
            </button>
          </div>
          
          <div className="mt-8 p-4 bg-gradient-to-r from-yellow-400/20 to-orange-400/20 rounded-xl border border-yellow-400/30 backdrop-blur-sm">
            <p className="text-yellow-100 text-sm">
              <strong>⚡ Características:</strong> IA con 3 niveles, cronómetros, efectos de sonido, temas visuales, chat en tiempo real y mucho más!
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <nav className="glass-effect border-b-2 border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-3xl font-bold neon-text">
                ♟️ Ajedrez Online
              </h1>
              {currentView !== 'menu' && (
                <button
                  onClick={() => setCurrentView('menu')}
                  className="hologram-button px-4 py-2 rounded-lg text-sm"
                >
                  🏠 Inicio
                </button>
              )}
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="hologram-button px-3 py-2 rounded-lg text-sm"
              >
                ⚙️
              </button>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-white font-semibold">👑 {username}</span>
              <div className="text-white text-sm">
                🏆 {gameStats.wins}W-{gameStats.losses}L-{gameStats.draws}D
              </div>
              <button
                onClick={() => setIsLoggedIn(false)}
                className="bg-red-500/80 backdrop-blur text-white px-4 py-2 rounded-lg hover:bg-red-600 transition duration-200"
              >
                🚪 Salir
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Panel de configuraciones */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-effect p-6 rounded-2xl max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4">⚙️ Configuraciones</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-white text-sm mb-2 block">🎨 Tema del Tablero</label>
                <select 
                  value={theme} 
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full p-2 rounded bg-white/10 text-white border border-white/30"
                >
                  <option value="classic">🏛️ Clásico</option>
                  <option value="neon">🌈 Neón</option>
                  <option value="space">🚀 Espacial</option>
                </select>
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-white">🔊 Sonidos</label>
                <button 
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`px-3 py-1 rounded ${soundEnabled ? 'bg-green-500' : 'bg-red-500'} text-white`}
                >
                  {soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              
              <div className="flex items-center justify-between">
                <label className="text-white">📜 Historial</label>
                <button 
                  onClick={() => setShowMoveHistory(!showMoveHistory)}
                  className={`px-3 py-1 rounded ${showMoveHistory ? 'bg-green-500' : 'bg-red-500'} text-white`}
                >
                  {showMoveHistory ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
            
            <button 
              onClick={() => setShowSettings(false)}
              className="hologram-button w-full mt-4 p-2 rounded-lg"
            >
              ✅ Aplicar
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {message && (
          <div className="mb-6 glass-effect p-4 border-l-4 border-cyan-400 rounded-lg floating-card">
            <p className="text-cyan-100 font-medium">{message}</p>
          </div>
        )}

        {currentView === 'menu' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Juego Local */}
            <div
              onClick={startLocalGame}
              className="group glass-effect p-6 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-blue-500 floating-card"
            >
              <div className="text-5xl mb-4 group-hover:animate-bounce">🎮</div>
              <h3 className="text-xl font-bold mb-3 text-white">Juego Local</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                Juega contra un amigo en el mismo dispositivo. Turnos alternados.
              </p>
            </div>

            {/* IA - Fácil */}
            <div
              onClick={() => startAIGame('easy')}
              className="group glass-effect p-6 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-green-500 floating-card"
            >
              <div className="text-5xl mb-4 group-hover:animate-bounce">🤖</div>
              <h3 className="text-xl font-bold mb-3 text-white">IA Fácil</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                Perfecto para principiantes. Movimientos aleatorios básicos.
              </p>
            </div>

            {/* IA - Medio */}
            <div
              onClick={() => startAIGame('medium')}
              className="group glass-effect p-6 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-yellow-500 floating-card"
            >
              <div className="text-5xl mb-4 group-hover:animate-bounce">🧠</div>
              <h3 className="text-xl font-bold mb-3 text-white">IA Medio</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                Desafío equilibrado. Prefiere capturas y mejores posiciones.
              </p>
            </div>

            {/* IA - Difícil */}
            <div
              onClick={() => startAIGame('hard')}
              className="group glass-effect p-6 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-red-500 floating-card"
            >
              <div className="text-5xl mb-4 group-hover:animate-bounce">🔥</div>
              <h3 className="text-xl font-bold mb-3 text-white">IA Difícil</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                Desafío extremo. Estrategia avanzada y mejores capturas.
              </p>
            </div>

            {/* Crear Sala Online */}
            <div
              onClick={createRoom}
              className="group glass-effect p-6 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-purple-500 floating-card"
            >
              <div className="text-5xl mb-4 group-hover:animate-bounce">🌐</div>
              <h3 className="text-xl font-bold mb-3 text-white">Crear Sala</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                Crea sala online y obtén código para compartir.
              </p>
            </div>

            {/* Unirse a Sala */}
            <div
              onClick={joinRoom}
              className="group glass-effect p-6 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-cyan-500 floating-card"
            >
              <div className="text-5xl mb-4 group-hover:animate-bounce">🔗</div>
              <h3 className="text-xl font-bold mb-3 text-white">Unirse a Sala</h3>
              <p className="text-gray-300 text-sm leading-relaxed">
                ¿Tienes código de sala? Únete inmediatamente.
              </p>
            </div>

            {/* Estadísticas */}
            <div className="glass-effect p-6 rounded-2xl shadow-xl border-2 border-gold-500/30">
              <div className="text-5xl mb-4">📊</div>
              <h3 className="text-xl font-bold mb-3 text-white">Estadísticas</h3>
              <div className="space-y-2 text-sm text-gray-300">
                <div>🏆 Victorias: {gameStats.wins}</div>
                <div>💔 Derrotas: {gameStats.losses}</div>
                <div>🤝 Empates: {gameStats.draws}</div>
                <div>🎯 Total: {gameStats.totalGames}</div>
              </div>
            </div>

            {/* Logros */}
            <div className="glass-effect p-6 rounded-2xl shadow-xl border-2 border-yellow-500/30">
              <div className="text-5xl mb-4">🎖️</div>
              <h3 className="text-xl font-bold mb-3 text-white">Logros</h3>
              <div className="space-y-1 text-xs text-gray-300">
                <div>{gameStats.totalGames >= 1 ? '✅' : '⭕'} Primera partida</div>
                <div>{gameStats.wins >= 1 ? '✅' : '⭕'} Primera victoria</div>
                <div>{gameStats.wins >= 5 ? '✅' : '⭕'} 5 victorias</div>
                <div>{gameStats.totalGames >= 10 ? '✅' : '⭕'} 10 partidas</div>
              </div>
            </div>
          </div>
        )}

        {(currentView === 'game' || currentView === 'online') && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Panel Izquierdo - Información del Juego */}
            <div className="lg:col-span-1 space-y-4">
              {/* Cronómetros */}
              <div className="glass-effect p-4 rounded-xl">
                <h3 className="text-white font-bold mb-3">⏱️ Cronómetros</h3>
                <div className="space-y-3">
                  <div className={`p-3 rounded-lg ${currentPlayer === 'black' ? 'bg-gray-800' : 'bg-gray-600'}`}>
                    <div className="text-white text-sm">⚫ Negras</div>
                    <div className="digital-clock text-lg">{formatTime(timeLeft.black)}</div>
                  </div>
                  <div className={`p-3 rounded-lg ${currentPlayer === 'white' ? 'bg-gray-100 text-gray-800' : 'bg-gray-400'}`}>
                    <div className="text-sm">⚪ Blancas</div>
                    <div className={`digital-clock text-lg ${currentPlayer === 'white' ? 'text-gray-800' : ''}`}>
                      {formatTime(timeLeft.white)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Piezas Capturadas */}
              <div className="glass-effect p-4 rounded-xl">
                <h3 className="text-white font-bold mb-3">🏴 Capturas</h3>
                <div className="space-y-2">
                  <div>
                    <div className="text-white text-sm mb-1">⚫ Negras:</div>
                    <div className="flex flex-wrap gap-1">
                      {capturedPieces.black.map((piece, i) => (
                        <span key={i} className="captured-piece text-lg">{pieces[piece]}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-white text-sm mb-1">⚪ Blancas:</div>
                    <div className="flex flex-wrap gap-1">
                      {capturedPieces.white.map((piece, i) => (
                        <span key={i} className="captured-piece text-lg">{pieces[piece]}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Info del Modo de Juego */}
              <div className="glass-effect p-4 rounded-xl">
                <h3 className="text-white font-bold mb-3">🎮 Modo de Juego</h3>
                <div className="text-gray-300 text-sm space-y-1">
                  <div>Modo: {gameMode === 'ai' ? `🤖 IA ${aiDifficulty.toUpperCase()}` : 
                             gameMode === 'online' ? '🌐 Online' : '👥 Local'}</div>
                  <div>Tema: {theme === 'classic' ? '🏛️ Clásico' : 
                           theme === 'neon' ? '🌈 Neón' : '🚀 Espacial'}</div>
                  <div>Sonidos: {soundEnabled ? '🔊 ON' : '🔇 OFF'}</div>
                </div>
              </div>
            </div>

            {/* Tablero Principal */}
            <div className="lg:col-span-2 flex flex-col items-center space-y-6">
              <div className="glass-effect p-8 rounded-2xl shadow-2xl floating-card">
                <div className="text-center mb-6">
                  <h2 className="text-3xl font-bold text-white mb-2">
                    {currentView === 'online' ? `🌐 Sala: ${roomId}` : 
                     gameMode === 'ai' ? `🤖 vs IA ${aiDifficulty.toUpperCase()}` : '🎮 Juego Local'}
                  </h2>
                  {currentView === 'online' && !gameStarted && (
                    <p className="text-amber-400 font-semibold animate-pulse">⏳ Esperando oponente...</p>
                  )}
                  <div className={`inline-flex items-center px-6 py-3 rounded-full font-bold text-xl shadow-lg ${
                    currentPlayer === 'white' 
                      ? 'bg-white text-gray-800 shadow-white/20' 
                      : 'bg-gray-800 text-white shadow-gray-800/20'
                  }`}>
                    {currentPlayer === 'white' ? '⚪ Turno de Blancas' : '⚫ Turno de Negras'}
                  </div>
                </div>

                <div className="flex justify-center mb-6">
                  {renderBoard()}
                </div>

                <div className="flex justify-center space-x-4">
                  <button
                    onClick={resetBoard}
                    className="hologram-button px-6 py-3 rounded-lg font-semibold"
                  >
                    🔄 Reiniciar
                  </button>
                  <button
                    onClick={() => setCurrentView('menu')}
                    className="hologram-button px-6 py-3 rounded-lg font-semibold"
                  >
                    🏠 Menú
                  </button>
                  <button
                    onClick={() => setIsTimerActive(!isTimerActive)}
                    className={`px-6 py-3 rounded-lg font-semibold ${
                      isTimerActive ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
                    } text-white transition duration-200`}
                  >
                    {isTimerActive ? '⏸️ Pausar' : '▶️ Continuar'}
                  </button>
                </div>
              </div>
            </div>

            {/* Panel Derecho - Historial y Chat */}
            <div className="lg:col-span-1 space-y-4">
              {/* Historial de Movimientos */}
              {showMoveHistory && (
                <div className="glass-effect p-4 rounded-xl">
                  <h3 className="text-white font-bold mb-3">📜 Historial</h3>
                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {moveHistory.length === 0 ? (
                      <p className="text-gray-400 text-sm">No hay movimientos aún</p>
                    ) : (
                      moveHistory.map((move, i) => (
                        <div key={i} className="text-gray-300 text-xs p-2 bg-white/5 rounded">
                          {i + 1}. {move}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Chat (solo para juegos online) */}
              {currentView === 'online' && gameStarted && (
                <div className="glass-effect p-4 rounded-xl">
                  <h3 className="text-white font-bold mb-3">💬 Chat</h3>
                  <div 
                    ref={chatRef}
                    className="max-h-40 overflow-y-auto space-y-1 mb-3"
                  >
                    {chatMessages.length === 0 ? (
                      <p className="text-gray-400 text-sm">No hay mensajes aún</p>
                    ) : (
                      chatMessages.map((msg, i) => (
                        <div key={i} className="text-xs">
                          <span className="text-cyan-400 font-semibold">{msg.username}:</span>
                          <span className="text-gray-300 ml-1">{msg.message}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                      placeholder="Escribe mensaje..."
                      className="flex-1 p-2 bg-white/10 border border-white/30 rounded text-white text-sm placeholder-white/50"
                    />
                    <button
                      onClick={sendChatMessage}
                      className="hologram-button px-3 py-2 rounded text-sm"
                    >
                      📤
                    </button>
                  </div>
                </div>
              )}

              {/* Consejos del Juego */}
              <div className="glass-effect p-4 rounded-xl">
                <h3 className="text-white font-bold mb-3">💡 Consejos</h3>
                <div className="text-gray-300 text-xs space-y-1">
                  <div>• Selecciona una pieza para ver movimientos posibles</div>
                  <div>• Los cuadros verdes muestran movimientos válidos</div>
                  <div>• Los cuadros azules muestran el último movimiento</div>
                  {gameMode === 'ai' && (
                    <div>• La IA juega con las piezas negras</div>
                  )}
                  {soundEnabled && (
                    <div>• Los sonidos indican diferentes tipos de movimiento</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;