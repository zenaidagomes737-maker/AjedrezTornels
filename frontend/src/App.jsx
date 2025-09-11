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
  const [currentView, setCurrentView] = useState('menu'); // menu, game, online
  const [board, setBoard] = useState(getInitialBoard());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState('white');
  const [roomId, setRoomId] = useState('');
  const [gameStarted, setGameStarted] = useState(false);

  useEffect(() => {
    if (isLoggedIn) {
      const newSocket = io(window.location.origin);
      setSocket(newSocket);

      newSocket.on('connect', () => {
        console.log('Connected to server');
        newSocket.emit('login', username);
      });

      newSocket.on('roomCreated', ({ roomId }) => {
        setRoomId(roomId);
        alert(`Sala creada! Código: ${roomId}`);
      });

      newSocket.on('gameStart', ({ board, currentPlayer }) => {
        setBoard(board);
        setCurrentPlayer(currentPlayer);
        setGameStarted(true);
        setCurrentView('online');
      });

      newSocket.on('moveMade', ({ board, currentPlayer }) => {
        setBoard(board);
        setCurrentPlayer(currentPlayer);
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
    if (currentView !== 'game' && currentView !== 'online') return;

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

        if (isWhitePiece === isWhiteTurn) {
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

        if (isWhitePiece === isWhiteTurn) {
          setSelectedSquare([row, col]);
        }
      }
    }
  };

  const resetBoard = () => {
    setBoard(getInitialBoard());
    setSelectedSquare(null);
    setCurrentPlayer('white');
  };

  const createRoom = () => {
    if (socket) {
      socket.emit('createRoom');
    }
  };

  const joinRoom = () => {
    const roomCode = prompt('Ingresa el código de la sala:');
    if (roomCode && socket) {
      socket.emit('joinRoom', roomCode);
      setRoomId(roomCode);
      setCurrentView('online');
    }
  };

  const renderBoard = () => {
    return (
      <div className="grid grid-cols-8 border-2 border-gray-800 inline-block">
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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-purple-900">
        <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full mx-4">
          <h1 className="text-3xl font-bold text-center mb-6 text-gray-800">
            ♟️ Ajedrez Online
          </h1>
          <div className="space-y-4">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ingresa tu nombre de usuario"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            />
            <button
              onClick={handleLogin}
              className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition duration-200"
            >
              Iniciar Sesión
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-800">♟️ Ajedrez Online</h1>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600">Bienvenido, {username}</span>
              <button
                onClick={() => setIsLoggedIn(false)}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {currentView === 'menu' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div
              onClick={() => setCurrentView('game')}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer transition duration-200"
            >
              <h3 className="text-xl font-semibold mb-2">🎮 Juego Local</h3>
              <p className="text-gray-600">Juega contra un amigo en el mismo dispositivo</p>
            </div>

            <div
              onClick={createRoom}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer transition duration-200"
            >
              <h3 className="text-xl font-semibold mb-2">🌐 Crear Sala</h3>
              <p className="text-gray-600">Crea una sala para jugar online</p>
            </div>

            <div
              onClick={joinRoom}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer transition duration-200"
            >
              <h3 className="text-xl font-semibold mb-2">🔗 Unirse a Sala</h3>
              <p className="text-gray-600">Únete a una sala existente</p>
            </div>

            <div className="bg-gray-100 p-6 rounded-lg shadow-md opacity-50">
              <h3 className="text-xl font-semibold mb-2">🏆 Torneos</h3>
              <p className="text-gray-600">Próximamente...</p>
            </div>
          </div>
        )}

        {(currentView === 'game' || currentView === 'online') && (
          <div className="flex flex-col items-center space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-lg">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">
                  {currentView === 'online' ? `Sala: ${roomId}` : 'Juego Local'}
                </h2>
                <div className="text-right">
                  <p className="text-sm text-gray-600">
                    Turno: {currentPlayer === 'white' ? 'Blancas' : 'Negras'}
                  </p>
                  {currentView === 'online' && !gameStarted && (
                    <p className="text-sm text-yellow-600">Esperando jugador...</p>
                  )}
                </div>
              </div>

              {renderBoard()}

              <div className="mt-4 flex justify-center space-x-4">
                <button
                  onClick={resetBoard}
                  className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
                >
                  Reiniciar
                </button>
                <button
                  onClick={() => setCurrentView('menu')}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  Volver al Menú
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