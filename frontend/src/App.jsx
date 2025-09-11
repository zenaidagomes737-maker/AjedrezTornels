import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    if (isLoggedIn) {
      const newSocket = io();
      setSocket(newSocket);

      newSocket.on('connect', () => {
        console.log('Conectado al servidor');
        newSocket.emit('login', username);
        setMessage('¡Conectado al servidor!');
      });

      newSocket.on('loginSuccess', () => {
        setMessage('¡Sesión iniciada correctamente!');
      });

      newSocket.on('roomCreated', ({ roomId }) => {
        setRoomId(roomId);
        setMessage(`¡Sala creada! Código: ${roomId}. Comparte este código con tu oponente.`);
      });

      newSocket.on('gameStart', ({ board, currentPlayer }) => {
        setBoard(board);
        setCurrentPlayer(currentPlayer);
        setGameStarted(true);
        setCurrentView('online');
        setMessage('¡La partida ha comenzado! ¡Buena suerte!');
      });

      newSocket.on('moveMade', ({ board, currentPlayer }) => {
        setBoard(board);
        setCurrentPlayer(currentPlayer);
      });

      newSocket.on('playerLeft', () => {
        setMessage('El otro jugador se desconectó.');
        setGameStarted(false);
      });

      newSocket.on('error', (error) => {
        setMessage(`Error: ${error}`);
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

  const handleLogin = () => {
    if (!username.trim()) {
      alert('Por favor ingresa un nombre de usuario');
      return;
    }
    setIsLoggedIn(true);
  };

  const handleSquareClick = (row, col) => {
    if (selectedSquare) {
      const [fromRow, fromCol] = selectedSquare;
      
      if (fromRow === row && fromCol === col) {
        setSelectedSquare(null);
        return;
      }

      const piece = board[fromRow][fromCol];
      if (piece) {
        const isWhitePiece = piece === piece.toUpperCase();
        const isWhiteTurn = currentPlayer === 'white';

        if (isWhitePiece === isWhiteTurn || currentView === 'game') {
          const newBoard = [...board];
          newBoard[row][col] = newBoard[fromRow][fromCol];
          newBoard[fromRow][fromCol] = null;
          setBoard(newBoard);

          if (currentView === 'online' && socket && gameStarted) {
            socket.emit('makeMove', {
              roomId,
              from: { row: fromRow, col: fromCol },
              to: { row, col }
            });
          } else {
            setCurrentPlayer(currentPlayer === 'white' ? 'black' : 'white');
          }
        }
      }
      setSelectedSquare(null);
    } else {
      const piece = board[row][col];
      if (piece) {
        const isWhitePiece = piece === piece.toUpperCase();
        const isWhiteTurn = currentPlayer === 'white';

        if (isWhitePiece === isWhiteTurn || currentView === 'game') {
          setSelectedSquare([row, col]);
        }
      }
    }
  };

  const resetBoard = () => {
    setBoard(getInitialBoard());
    setSelectedSquare(null);
    setCurrentPlayer('white');
    setMessage('Tablero reiniciado');
  };

  const createRoom = () => {
    if (socket) {
      socket.emit('createRoom');
      setMessage('Creando sala...');
    }
  };

  const joinRoom = () => {
    const roomCode = prompt('Ingresa el código de la sala:');
    if (roomCode && socket) {
      socket.emit('joinRoom', roomCode.toUpperCase());
      setRoomId(roomCode.toUpperCase());
      setCurrentView('online');
      setMessage('Uniéndose a la sala...');
    }
  };

  const renderBoard = () => {
    return (
      <div className="grid grid-cols-8 border-4 border-gray-800 shadow-2xl">
        {board.map((row, rowIndex) =>
          row.map((piece, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`chess-square ${
                (rowIndex + colIndex) % 2 === 0 ? 'light-square' : 'dark-square'
              } ${
                selectedSquare && selectedSquare[0] === rowIndex && selectedSquare[1] === colIndex
                  ? 'selected'
                  : ''
              }`}
              onClick={() => handleSquareClick(rowIndex, colIndex)}
            >
              {piece && <span className="chess-piece">{pieces[piece]}</span>}
            </div>
          ))
        )}
      </div>
    );
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-md w-full">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-2">
              ♟️ Ajedrez Online
            </h1>
            <p className="text-gray-600">Juega ajedrez con amigos en tiempo real</p>
          </div>
          <div className="space-y-4">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Tu nombre de usuario"
              className="w-full p-4 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500 focus:border-transparent text-lg"
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            />
            <button
              onClick={handleLogin}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-xl hover:from-blue-700 hover:to-purple-700 transition duration-300 text-lg font-semibold shadow-lg"
            >
              🚀 Iniciar Sesión
            </button>
          </div>
          <div className="mt-8 p-4 bg-amber-50 rounded-xl border border-amber-200">
            <p className="text-amber-800 text-sm">
              <strong>💡 Consejo:</strong> Puedes jugar localmente contra un amigo o crear/unirte a salas online para jugar a distancia.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <nav className="bg-white/90 backdrop-blur shadow-xl border-b-2 border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                ♟️ Ajedrez Online
              </h1>
              {currentView !== 'menu' && (
                <button
                  onClick={() => setCurrentView('menu')}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition duration-200"
                >
                  🏠 Inicio
                </button>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700 font-semibold">👋 {username}</span>
              <button
                onClick={() => setIsLoggedIn(false)}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition duration-200"
              >
                🚪 Salir
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {message && (
          <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-lg">
            <p className="text-blue-800 font-medium">{message}</p>
          </div>
        )}

        {currentView === 'menu' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div
              onClick={() => {
                setCurrentView('game');
                resetBoard();
                setMessage('¡Partida local iniciada! Los turnos se alternan automáticamente.');
              }}
              className="group bg-white p-8 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-blue-500"
            >
              <div className="text-6xl mb-4 group-hover:animate-bounce">🎮</div>
              <h3 className="text-2xl font-bold mb-3 text-gray-800">Juego Local</h3>
              <p className="text-gray-600 leading-relaxed">
                Juega contra un amigo en el mismo dispositivo. Perfecto para partidas cara a cara.
              </p>
            </div>

            <div
              onClick={createRoom}
              className="group bg-white p-8 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-green-500"
            >
              <div className="text-6xl mb-4 group-hover:animate-bounce">🌐</div>
              <h3 className="text-2xl font-bold mb-3 text-gray-800">Crear Sala</h3>
              <p className="text-gray-600 leading-relaxed">
                Crea una sala online y obtén un código para compartir con tu oponente.
              </p>
            </div>

            <div
              onClick={joinRoom}
              className="group bg-white p-8 rounded-2xl shadow-xl hover:shadow-2xl cursor-pointer transition-all duration-300 hover:-translate-y-2 border-2 border-transparent hover:border-purple-500"
            >
              <div className="text-6xl mb-4 group-hover:animate-bounce">🔗</div>
              <h3 className="text-2xl font-bold mb-3 text-gray-800">Unirse a Sala</h3>
              <p className="text-gray-600 leading-relaxed">
                ¿Tienes un código de sala? Únete y comienza a jugar inmediatamente.
              </p>
            </div>
          </div>
        )}

        {(currentView === 'game' || currentView === 'online') && (
          <div className="flex flex-col items-center space-y-8">
            <div className="bg-white p-8 rounded-2xl shadow-2xl">
              <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 space-y-4 md:space-y-0">
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">
                    {currentView === 'online' ? `🌐 Sala: ${roomId}` : '🎮 Juego Local'}
                  </h2>
                  {currentView === 'online' && !gameStarted && (
                    <p className="text-amber-600 font-semibold mt-2">⏳ Esperando oponente...</p>
                  )}
                </div>
                <div className="text-center md:text-right">
                  <p className="text-lg text-gray-600 mb-2">
                    <span className="font-semibold">Turno:</span>
                  </p>
                  <div className={`inline-flex items-center px-4 py-2 rounded-full font-bold text-lg ${
                    currentPlayer === 'white' 
                      ? 'bg-gray-100 text-gray-800' 
                      : 'bg-gray-800 text-white'
                  }`}>
                    {currentPlayer === 'white' ? '⚪ Blancas' : '⚫ Negras'}
                  </div>
                </div>
              </div>

              <div className="flex justify-center mb-6">
                {renderBoard()}
              </div>

              <div className="flex justify-center space-x-4">
                <button
                  onClick={resetBoard}
                  className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition duration-200 font-semibold"
                >
                  🔄 Reiniciar
                </button>
                <button
                  onClick={() => setCurrentView('menu')}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition duration-200 font-semibold"
                >
                  🏠 Menú Principal
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;