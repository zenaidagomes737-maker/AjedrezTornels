// Motor de IA mejorado con estrategias de nivel maestro
export class ChessAI {
  // Base de datos de aperturas maestras (simplificada)
  static OPENING_BOOK = {
    'e2e4': { // Apertura de peón de rey
      'e7e5': { // Respuesta con peón de rey
        'g1f3': { // Caballo rey
          'b8c6': { // Caballo dama
            'f1b5': 'Ruy López',
            'f1c4': 'Giuoco Piano',
            'd2d4': 'Ataque del Centro'
          }
        }
      },
      'e7e6': 'Defensa Francesa',
      'c7c5': 'Defensa Siciliana',
      'e7e5 g1f3 b8c6 f1b5': 'Ruy López',
      'e7e5 g1f3 b8c6 f1c4': 'Giuoco Piano',
      'e7e5 f2f4': 'Gambito de Rey',
      'd7d5': 'Defensa Escocesa',
      'g8f6': 'Defensa Alekhine'
    },
    'd2d4': { // Apertura de peón de dama
      'd7d5': {
        'c2c4': 'Gambito de Dama',
        'g1f3': 'Sistema Colle',
        'c1f4': 'Sistema de Londres'
      },
      'g8f6': 'Defensa India'
    }
  };

  // Tablas de finales básicas (simplificadas)
  static ENDGAME_KNOWLEDGE = {
    // Finales básicos ganadores
    'KQk': 'MATE_IN_2', // Rey y Dama vs Rey
    'KRk': 'MATE_IN_7', // Rey y Torre vs Rey
    'KBBk': 'MATE_IN_19', // Dos alfiles y rey vs rey
    'KBNk': 'MATE_IN_33', // Caballo, alfil y rey vs rey (posición correcta)
    
    // Finales de tablas
    'Kk': 'DRAW', // Rey vs Rey
    'KBk': 'DRAW', // Rey y alfil vs rey
    'KNk': 'DRAW', // Rey y caballo vs rey
    'KNNk': 'DRAW', // Dos caballos y rey vs rey (no hay mate forzado)
    'KBkb': 'DRAW', // Alfiles en el mismo color son tablas con defensa correcta
  };
  constructor(difficulty = 'medium') {
    this.difficulty = difficulty;
    this.pieceValues = {
      'p': 100, 'n': 320, 'b': 330, 'r': 500, 'q': 900, 'k': 20000
    };
    
    // Tablas de posición para evaluar la colocación de piezas
    this.positionTables = {
      'p': [ // Peones
        [0,  0,  0,  0,  0,  0,  0,  0],
        [50, 50, 50, 50, 50, 50, 50, 50],
        [10, 10, 20, 30, 30, 20, 10, 10],
        [5,  5, 10, 25, 25, 10,  5,  5],
        [0,  0,  0, 20, 20,  0,  0,  0],
        [5, -5,-10,  0,  0,-10, -5,  5],
        [5, 10, 10,-20,-20, 10, 10,  5],
        [0,  0,  0,  0,  0,  0,  0,  0]
      ],
      'n': [ // Caballos
        [-50,-40,-30,-30,-30,-30,-40,-50],
        [-40,-20,  0,  0,  0,  0,-20,-40],
        [-30,  0, 10, 15, 15, 10,  0,-30],
        [-30,  5, 15, 20, 20, 15,  5,-30],
        [-30,  0, 15, 20, 20, 15,  0,-30],
        [-30,  5, 10, 15, 15, 10,  5,-30],
        [-40,-20,  0,  5,  5,  0,-20,-40],
        [-50,-40,-30,-30,-30,-30,-40,-50]
      ],
      'b': [ // Alfiles
        [-20,-10,-10,-10,-10,-10,-10,-20],
        [-10,  0,  0,  0,  0,  0,  0,-10],
        [-10,  0,  5, 10, 10,  5,  0,-10],
        [-10,  5,  5, 10, 10,  5,  5,-10],
        [-10,  0, 10, 10, 10, 10,  0,-10],
        [-10, 10, 10, 10, 10, 10, 10,-10],
        [-10,  5,  0,  0,  0,  0,  5,-10],
        [-20,-10,-10,-10,-10,-10,-10,-20]
      ],
      'r': [ // Torres
        [0,  0,  0,  0,  0,  0,  0,  0],
        [5, 10, 10, 10, 10, 10, 10,  5],
        [-5,  0,  0,  0,  0,  0,  0, -5],
        [-5,  0,  0,  0,  0,  0,  0, -5],
        [-5,  0,  0,  0,  0,  0,  0, -5],
        [-5,  0,  0,  0,  0,  0,  0, -5],
        [-5,  0,  0,  0,  0,  0,  0, -5],
        [0,  0,  0,  5,  5,  0,  0,  0]
      ],
      'q': [ // Reina
        [-20,-10,-10, -5, -5,-10,-10,-20],
        [-10,  0,  0,  0,  0,  0,  0,-10],
        [-10,  0,  5,  5,  5,  5,  0,-10],
        [-5,  0,  5,  5,  5,  5,  0, -5],
        [0,  0,  5,  5,  5,  5,  0, -5],
        [-10,  5,  5,  5,  5,  5,  0,-10],
        [-10,  0,  5,  0,  0,  0,  0,-10],
        [-20,-10,-10, -5, -5,-10,-10,-20]
      ],
      'k': [ // Rey (medio juego)
        [-30,-40,-40,-50,-50,-40,-40,-30],
        [-30,-40,-40,-50,-50,-40,-40,-30],
        [-30,-40,-40,-50,-50,-40,-40,-30],
        [-30,-40,-40,-50,-50,-40,-40,-30],
        [-20,-30,-30,-40,-40,-30,-30,-20],
        [-10,-20,-20,-20,-20,-20,-20,-10],
        [20, 20,  0,  0,  0,  0, 20, 20],
        [20, 30, 10,  0,  0, 10, 30, 20]
      ]
    };
  }

  // Función principal para obtener el mejor movimiento
  getBestMove(board, isWhite = false, depth = null, moveHistory = []) {
    const maxDepth = this.getDepthByDifficulty(depth);
    const startTime = Date.now();
    
    try {
      // 1. Verificar si estamos en una apertura conocida
      const openingMove = this.getBookMove(moveHistory);
      if (openingMove) {
        console.log('Usando apertura maestra:', openingMove.name);
        return { ...openingMove.move, isBookMove: true };
      }
      
      // 2. Verificar si es un final conocido
      const endgameResult = this.evaluateEndgame(board, isWhite);
      if (endgameResult) {
        console.log('Final conocido detectado:', endgameResult);
        // Si es mate forzado, aumentar la profundidad
        if (endgameResult.includes('MATE_IN')) {
          depth = Math.max(depth || 0, 6); // Buscar más profundo para mates
        }
      }
      
      // 3. Usar minimax con búsqueda quiescente
      const result = this.minimax(
        board, 
        maxDepth, 
        -Infinity, 
        Infinity, 
        !isWhite, 
        startTime,
        5000, // 5 segundos máximo
        true, // Usar búsqueda quiescente
        moveHistory
      );
      
      // 4. Si el puntaje es muy bajo, podría ser mejor rendirse
      if (result.score < -9000 && !this.hasForcedMateInN(board, isWhite, 3)) {
        console.log('Posición perdida, intentando jugada desesperada');
        const desperateMove = this.findDesperationMove(board, isWhite);
        if (desperateMove) return desperateMove;
      }
      
      return result.move;
    } catch (error) {
      console.warn('Error en IA, usando movimiento aleatorio:', error);
      return this.getRandomMove(board, !isWhite);
    }
  }
  
  // Buscar en el libro de aperturas
  getBookMove(moveHistory) {
    if (moveHistory.length === 0) return null;
       
    let current = ChessAI.OPENING_BOOK;
    let path = '';
    
    // Reconstruir el camino de movimientos
    for (const move of moveHistory) {
      const moveStr = `${move.from}${move.to}`.toLowerCase();
      if (current[moveStr]) {
        path += ` ${moveStr}`;
        current = current[moveStr];
      } else {
        break;
      }
    }
    
    // Si encontramos una continuación en el libro
    if (typeof current === 'string') {
      // Devolver una jugada aleatoria de las disponibles
      const moves = Object.keys(ChessAI.OPENING_BOOK);
      const randomMove = moves[Math.floor(Math.random() * moves.length)];
      return {
        name: current,
        move: this.parseMoveString(randomMove)
      };
    } else if (Object.keys(current).length > 0) {
      // Tomar una jugada aleatoria de las disponibles
      const moves = Object.keys(current);
      const randomMove = moves[Math.floor(Math.random() * moves.length)];
      return {
        name: current[randomMove],
        move: this.parseMoveString(randomMove)
      };
    }
    
    return null;
  }
  
  // Evaluar si estamos en un final conocido
  evaluateEndgame(board, isWhite) {
    const pieces = this.countPieces(board);
    const whitePieces = [];
    const blackPieces = [];
    
    for (const piece in pieces) {
      if (piece === piece.toUpperCase()) {
        whitePieces.push(piece.toUpperCase());
      } else {
        blackPieces.push(piece.toUpperCase());
      }
    }
    
    // Ordenar las piezas para la comparación
    whitePieces.sort();
    blackPieces.sort();
    
    const whiteKey = `K${whitePieces.join('')}`;
    const blackKey = `K${blackPieces.join('')}`;
    
    // Verificar si es un final conocido
    if (ChessAI.ENDGAME_KNOWLEDGE[whiteKey] || ChessAI.ENDGAME_KNOWLEDGE[blackKey]) {
      return ChessAI.ENDGAME_KNOWLEDGE[whiteKey] || ChessAI.ENDGAME_KNOWLEDGE[blackKey];
    }
    
    return null;
  }
  
  // Contar piezas en el tablero
  countPieces(board) {
    const counts = {};
    
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if (piece) {
          counts[piece] = (counts[piece] || 0) + 1;
        }
      }
    }
    
    return counts;
  }
  
  // Buscar un movimiento desesperado cuando la posición está perdida
  findDesperationMove(board, isWhite) {
    // Intentar sacrificios de pieza
    const moves = this.getAllPossibleMoves(board, isWhite);
    
    // Ordenar por valor de pieza (las más valiosas primero)
    moves.sort((a, b) => {
      const pieceA = board[a.to[0]][a.to[1]];
      const pieceB = board[b.to[0]][b.to[1]];
      const valueA = pieceA ? this.pieceValues[pieceA.toLowerCase()] : 0;
      const valueB = pieceB ? this.pieceValues[pieceB.toLowerCase()] : 0;
      return valueB - valueA; // Orden descendente
    });
    
    // Tomar el mejor sacrificio disponible
    return moves.length > 0 ? moves[0] : null;
  }
  
  // Verificar si hay un mate forzado en N movimientos
  hasForcedMateInN(board, isWhite, depth) {
    if (depth <= 0) return false;
    
    const moves = this.getAllPossibleMoves(board, isWhite);
    
    for (const move of moves) {
      const newBoard = this.makeMove(board, move);
      
      // Si este movimiento da jaque mate, retornar verdadero
      if (this.isCheckmate(newBoard, !isWhite)) {
        return true;
      }
      
      // Verificar si el oponente puede escapar del mate
      const opponentMoves = this.getAllPossibleMoves(newBoard, !isWhite);
      let canEscape = false;
      
      for (const oppMove of opponentMoves) {
        const nextBoard = this.makeMove(newBoard, oppMove);
        
        // Si el oponente puede evitar el mate, salir del bucle
        if (!this.hasForcedMateInN(nextBoard, isWhite, depth - 1)) {
          canEscape = true;
          break;
        }
      }
      
      // Si encontramos un movimiento que lleva a mate forzado, retornar verdadero
      if (!canEscape) {
        return true;
      }
    }
    
    return false;
  }

  // Determinar profundidad según dificultad
  getDepthByDifficulty(customDepth) {
    if (customDepth) return customDepth;
    
    switch (this.difficulty) {
      case 'easy': return 2;
      case 'medium': return 3;
      case 'hard': return 4;
      default: return 3;
    }
  }

  // Algoritmo Minimax con poda alfa-beta y búsqueda quiescente
  minimax(board, depth, alpha, beta, isMaximizing, startTime, timeLimit = 5000, quiesce = true, moveHistory = []) {
    // Límite de tiempo para evitar bloqueos
    if (Date.now() - startTime > timeLimit) {
      throw new Error('Tiempo límite excedido');
    }

    // Límite de tiempo
    if (Date.now() - startTime > timeLimit) {
      throw new Error('Tiempo límite excedido');
    }
    
    // Si llegamos a la profundidad máxima, evaluar la posición
    if (depth <= 0) {
      // Usar búsqueda quiescente para evitar el efecto horizonte
      if (quiesce) {
        return this.quiesce(board, alpha, beta, isMaximizing, startTime, timeLimit);
      }
      return { score: this.evaluateBoard(board, isMaximizing, moveHistory), move: null };
    }

    const moves = this.getAllPossibleMoves(board, isMaximizing);
    
    if (moves.length === 0) {
      // Jaque mate o empate
      const kingInCheck = this.isKingInCheck(board, isMaximizing);
      return { 
        score: kingInCheck ? (isMaximizing ? -20000 : 20000) : 0, 
        move: null 
      };
    }

    // Ordenar movimientos para mejorar la poda
    moves.sort((a, b) => this.scoreMoveHeuristic(b, board) - this.scoreMoveHeuristic(a, board));

    let bestMove = moves[0];
    
    if (isMaximizing) {
      let maxScore = -Infinity;
      
      for (const move of moves) {
        const newBoard = this.makeMove(board, move);
        const result = this.minimax(newBoard, depth - 1, alpha, beta, false, startTime, timeLimit);
        
        if (result.score > maxScore) {
          maxScore = result.score;
          bestMove = move;
        }
        
        alpha = Math.max(alpha, result.score);
        if (beta <= alpha) break; // Poda alfa-beta
      }
      
      return { score: maxScore, move: bestMove };
    } else {
      let minScore = Infinity;
      
      for (const move of moves) {
        const newBoard = this.makeMove(board, move);
        const result = this.minimax(newBoard, depth - 1, alpha, beta, true, startTime, timeLimit);
        
        if (result.score < minScore) {
          minScore = result.score;
          bestMove = move;
        }
        
        beta = Math.min(beta, result.score);
        if (beta <= alpha) break; // Poda alfa-beta
      }
      
      return { score: minScore, move: bestMove };
    }
  }

  // Heurística para ordenar movimientos (mejora la poda)
  scoreMoveHeuristic(move, board) {
    let score = 0;
    const { from, to } = move;
    const piece = board[from[0]][from[1]];
    const target = board[to[0]][to[1]];
    const isWhite = piece === piece.toUpperCase();
    
    // Priorizar capturas
    if (target) {
      score += this.pieceValues[target.toLowerCase()] * 10;
      // MVV-LVA: Most Valuable Victim - Least Valuable Attacker
      score += this.pieceValues[target.toLowerCase()] - this.pieceValues[piece.toLowerCase()];
    }
    
    // Priorizar movimientos hacia el centro
    const centerDistance = Math.abs(3.5 - to[0]) + Math.abs(3.5 - to[1]);
    score += (7 - centerDistance) * 2;
    
    // Bonificar desarrollo de piezas en apertura
    if (this.isOpeningPhase(board)) {
      if (piece.toLowerCase() === 'n' || piece.toLowerCase() === 'b') {
        const homeRow = isWhite ? 7 : 0;
        if (from[0] === homeRow) {
          score += 15; // Bonificar desarrollo inicial
        }
      }
      
      // Penalizar movimientos repetidos de la misma pieza
      if (piece.toLowerCase() === 'q' && from[0] === (isWhite ? 7 : 0)) {
        score -= 10; // Penalizar sacar la reina muy temprano
      }
    }
    
    // Bonificar jaques
    const testBoard = this.makeMove(board, move);
    if (this.isKingInCheck(testBoard, !isWhite)) {
      score += 20;
    }
    
    return score;
  }

  // Determinar si estamos en fase de apertura
  isOpeningPhase(board) {
    let developedPieces = 0;
    let totalPieces = 0;
    
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && piece.toLowerCase() !== 'p' && piece.toLowerCase() !== 'k') {
          totalPieces++;
          const isWhite = piece === piece.toUpperCase();
          const homeRow = isWhite ? 7 : 0;
          if (row !== homeRow) {
            developedPieces++;
          }
        }
      }
    }
    
    return developedPieces >= totalPieces / 2;
  }

  // Evaluar la posición del tablero
  evaluateBoard(board, isWhiteToMove, moveHistory = []) {
    let score = 0;
    let whiteMaterial = 0;
    let blackMaterial = 0;
    let whitePawnStructure = 0;
    let blackPawnStructure = 0;
    let whiteKingSafety = 0;
    let blackKingSafety = 0;
    let whiteMobility = 0;
    let blackMobility = 0;
    let whitePieceActivity = 0;
    let blackPieceActivity = 0;
    
    // Contadores de piezas para evaluación de finales
    let whitePieces = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    let blackPieces = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    
    // 1. Evaluación de material y estructura de peones
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if (!piece) continue;
        
        const isWhite = piece === piece.toUpperCase();
        const pieceLower = piece.toLowerCase();
        
        // Contar piezas
        if (isWhite) {
          whitePieces[pieceLower] = (whitePieces[pieceLower] || 0) + 1;
        } else {
          blackPieces[pieceLower] = (blackPieces[pieceLower] || 0) + 1;
        }
        
        // Valor material
        let pieceValue = this.pieceValues[pieceLower] || 0;
        
        // Valor posicional
        let positionalValue = 0;
        if (pieceLower === 'p') {
          // Tablas de peones son diferentes para blancas y negras
          positionalValue = isWhite ? 
            this.positionTables['p'][i][j] : 
            this.positionTables['p'][7-i][j];
            
          // Evaluación de estructura de peones
          if (isWhite) {
            whitePawnStructure += this.evaluatePawnStructure(board, i, j, true);
          } else {
            blackPawnStructure += this.evaluatePawnStructure(board, i, j, false);
          }
        } else {
          positionalValue = isWhite ? 
            this.positionTables[pieceLower][i][j] : 
            this.positionTables[pieceLower][7-i][j];
            
          // Actividad de piezas
          const activity = this.evaluatePieceActivity(board, i, j, isWhite);
          if (isWhite) {
            whitePieceActivity += activity;
          } else {
            blackPieceActivity += activity;
          }
        }
        
        // Seguridad del rey
        if (pieceLower === 'k') {
          const safety = this.evaluateKingSafety(board, i, j, isWhite);
          if (isWhite) {
            whiteKingSafety = safety;
          } else {
            blackKingSafety = safety;
          }
        }
        
        // Sumar al puntaje total
        const totalValue = pieceValue + positionalValue * 0.1;
        
        if (isWhite) {
          whiteMaterial += totalValue;
        } else {
          blackMaterial += totalValue;
        }
      }
    }
    
    // 2. Evaluar movilidad
    whiteMobility = this.evaluateMobility(board, true);
    blackMobility = this.evaluateMobility(board, false);
    
    // 3. Evaluar la fase del juego
    const gamePhase = this.evaluateGamePhase(whitePieces, blackPieces);
    
    // 4. Calcular puntuación final con pesos según la fase del juego
    let positionScore = 0;
    
    // Material (siempre importante)
    positionScore += (whiteMaterial - blackMaterial);
    
    // Estructura de peones (más importante en el medio juego)
    positionScore += (whitePawnStructure - blackPawnStructure) * gamePhase.middleGameWeight;
    
    // Seguridad del rey (más importante en el medio juego)
    positionScore += (whiteKingSafety - blackKingSafety) * gamePhase.middleGameWeight;
    
    // Movilidad (importante en todas las fases, pero más en el medio juego)
    positionScore += (whiteMobility - blackMobility) * (0.5 + 0.5 * gamePhase.middleGameWeight);
    
    // Actividad de piezas (importante en todas las fases)
    positionScore += (whitePieceActivity - blackPieceActivity) * 0.5;
    
    // Iniciativa (pequeño bonus para el jugador al que le toca mover)
    const initiativeBonus = isWhiteToMove ? 10 : -10;
    positionScore += initiativeBonus;
    
    // Evaluar tablas por repetición o regla de los 50 movimientos
    if (this.isDrawByRepetition(moveHistory) || this.isFiftyMoveDraw(moveHistory)) {
      // Si estamos perdiendo, forzar tablas
      if ((isWhiteToMove && positionScore < 0) || (!isWhiteToMove && positionScore > 0)) {
        return 0; // Tablas por acuerdo
      }
    }
    
    return positionScore;
  }
  
  // Evaluar la estructura de peones
  evaluatePawnStructure(board, row, col, isWhite) {
    let score = 0;
    const direction = isWhite ? -1 : 1;
    
    // Peones doblados
    for (let i = 0; i < 8; i++) {
      if (i !== col && board[row][i] && 
          board[row][i].toLowerCase() === 'p' && 
          (board[row][i] === 'P') === isWhite) {
        score -= 5; // Penalizar peones doblados
      }
    }
    
    // Peones aislados
    let hasPawnOnAdjacentFiles = false;
    for (let i = Math.max(0, col-1); i <= Math.min(7, col+1); i++) {
      if (i === col) continue;
      for (let j = 0; j < 8; j++) {
        const piece = board[j][i];
        if (piece && piece.toLowerCase() === 'p' && (piece === 'P') === isWhite) {
          hasPawnOnAdjacentFiles = true;
          break;
        }
      }
      if (hasPawnOnAdjacentFiles) break;
    }
    
    if (!hasPawnOnAdjacentFiles) {
      score -= 10; // Penalizar peones aislados
    }
    
    // Peones pasados
    let isPassed = true;
    const startRow = isWhite ? row - 1 : row + 1;
    const endRow = isWhite ? 0 : 7;
    const step = isWhite ? -1 : 1;
    
    for (let r = startRow; r !== endRow; r += step) {
      for (let c = Math.max(0, col-1); c <= Math.min(7, col+1); c++) {
        const piece = board[r][c];
        if (piece && piece.toLowerCase() === 'p' && (piece === 'P') !== isWhite) {
          isPassed = false;
          break;
        }
      }
      if (!isPassed) break;
    }
    
    if (isPassed) {
      // Bonificar peones pasados, más cuanto más avanzados estén
      const rank = isWhite ? 7 - row : row;
      score += 10 + rank * 5;
    }
    
    return score;
  }
  
  // Evaluar la actividad de una pieza
  evaluatePieceActivity(board, row, col, isWhite) {
    const piece = board[row][col].toLowerCase();
    let activity = 0;
    
    // Controles de casillas centrales
    const centerSquares = [[3,3],[3,4],[4,3],[4,4]];
    for (const [r, c] of centerSquares) {
      if (this.isSquareAttacked(board, r, c, isWhite)) {
        activity += 2;
      }
    }
    
    // Movilidad de piezas mayores
    if (piece === 'q' || piece === 'r' || piece === 'b') {
      const moves = this.getPieceMoves(board, row, col, isWhite);
      activity += moves.length * 0.5;
    }
    
    return activity;
  }
  
  // Evaluar la seguridad del rey
  evaluateKingSafety(board, row, col, isWhite) {
    let safety = 0;
    
    // Penalizar rey en el centro en el medio juego
    if (row >= 3 && row <= 4 && col >= 3 && col <= 4) {
      safety -= 20;
    }
    
    // Evaluar estructura de peones alrededor del rey
    const kingShield = [
      [row-1,col-1], [row-1,col], [row-1,col+1],
      [row,col-1],   /* rey */     [row,col+1],
      [row+1,col-1], [row+1,col], [row+1,col+1]
    ];
    
    let pawnShield = 0;
    for (const [r, c] of kingShield) {
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const piece = board[r][c];
        if (piece && piece.toLowerCase() === 'p' && (piece === 'P') === isWhite) {
          pawnShield++;
        }
      }
    }
    
    safety += pawnShield * 5; // Bonificar por peones que protegen al rey
    
    return safety;
  }
  
  // Evaluar la movilidad de un jugador
  evaluateMobility(board, isWhite) {
    let mobility = 0;
    
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if (piece && (piece === piece.toUpperCase()) === isWhite) {
          const moves = this.getPieceMoves(board, i, j, piece === piece.toUpperCase());
          mobility += moves.length;
        }
      }
    }
    
    return mobility;
  }
  
  // Determinar la fase del juego
  evaluateGamePhase(whitePieces, blackPieces) {
    // Contar material para determinar la fase del juego
    let totalPieces = 0;
    const pieceWeights = { q: 9, r: 5, b: 3, n: 3, p: 1 };
    
    for (const piece in pieceWeights) {
      totalPieces += (whitePieces[piece] + blackPieces[piece]) * pieceWeights[piece];
    }
    
    // Normalizar entre 0 (inicio) y 1 (final)
    const maxPieces = 2 * (1*9 + 2*5 + 2*3 + 2*3 + 8*1); // Máximo material posible
    const phase = 1 - (totalPieces / maxPieces);
    
    // Ponderaciones para abrir, medio juego y final
    const openingWeight = Math.max(0, 1 - phase * 2);
    const middleGameWeight = 1 - Math.abs(0.5 - phase) * 2;
    const endgameWeight = Math.max(0, phase * 2 - 1);
    
    return {
      phase,
      openingWeight,
      middleGameWeight,
      endgameWeight
    };
  }
  
  // Verificar si hay tablas por repetición
  isDrawByRepetition(moveHistory) {
    if (!Array.isArray(moveHistory) || moveHistory.length < 8) return false;
    // Si no tenemos información de posiciones previas, no forzamos tablas
    const recentMoves = moveHistory.slice(-8);
    const hasPositions = recentMoves.every(m => m && typeof m === 'object' && 'positionBefore' in m);
    if (!hasPositions) return false;
    const positionCounts = {};
    for (let i = 0; i < recentMoves.length; i += 2) {
      const position = recentMoves[i].positionBefore;
      if (!position) continue;
      positionCounts[position] = (positionCounts[position] || 0) + 1;
      if (positionCounts[position] >= 3) return true;
    }
    return false;
  }
  
  // Verificar si aplica la regla de los 50 movimientos
  isFiftyMoveDraw(moveHistory) {
    if (!Array.isArray(moveHistory) || moveHistory.length < 100) return false; // 50 jugadas completas
    const lastFifty = moveHistory.slice(-100);
    for (const move of lastFifty) {
      if (!move || typeof move !== 'object') return false;
      const movedPiece = move.piece || move.movedPiece;
      if (move.capturedPiece || (typeof movedPiece === 'string' && movedPiece.toLowerCase() === 'p')) {
        return false;
      }
    }
    return true;
  }
  
  // Obtener todos los movimientos posibles para un jugador
  getAllPossibleMoves(board, isWhite, capturesOnly = false) {
    const moves = [];
    
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col];
        if (piece && (piece === piece.toUpperCase()) === isWhite) {
          const pieceMoves = this.getPieceMovesWithValidation(board, row, col);
          moves.push(...pieceMoves);
        }
      }
    }
    
    if (capturesOnly) {
      return moves.filter(move => move.capturedPiece);
    }
    
    return moves;
  }
  
  // Obtener movimientos para una pieza específica
  getPieceMoves(board, row, col, isWhite) {
    const piece = board[row][col].toLowerCase();
    const moves = [];
    
    // Implementar lógica de movimiento para cada tipo de pieza
    switch (piece) {
      case 'p':
        return this.getPawnMoves(board, row, col, isWhite);
      case 'n':
        return this.getKnightMoves(board, row, col, isWhite);
      case 'b':
        return this.getBishopMoves(board, row, col, isWhite);
      case 'r':
        return this.getRookMoves(board, row, col, isWhite);
      case 'q':
        return this.getQueenMoves(board, row, col, isWhite);
      case 'k':
        return this.getKingMoves(board, row, col, isWhite);
      default:
        return [];
    }
  }
  
  // Movimientos de peón
  getPawnMoves(board, row, col, isWhite) {
    const moves = [];
    const direction = isWhite ? -1 : 1;
    const startRow = isWhite ? 6 : 1;
    
    // Movimiento hacia adelante
    if (this.isValidSquare(row + direction, col) && !board[row + direction][col]) {
      moves.push({ from: [row, col], to: [row + direction, col] });
      
      // Doble paso desde la posición inicial
      if (row === startRow && !board[row + 2 * direction][col]) {
        moves.push({ from: [row, col], to: [row + 2 * direction, col], isDoublePawnPush: true });
      }
    }
    
    // Capturas diagonales
    for (const dx of [-1, 1]) {
      const newRow = row + direction;
      const newCol = col + dx;
      if (this.isValidSquare(newRow, newCol)) {
        const target = board[newRow][newCol];
        if (target && (target === target.toUpperCase()) !== isWhite) {
          moves.push({ from: [row, col], to: [newRow, newCol], capturedPiece: target });
        }
      }
    }
    
    return moves;
  }

  getRookMoves(board, row, col, isWhite) {
    const moves = [];
    const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    
    for (const [dx, dy] of directions) {
      for (let i = 1; i < 8; i++) {
        const newRow = row + dx * i;
        const newCol = col + dy * i;
        
        if (!this.isValidSquare(newRow, newCol)) break;
        
        const target = board[newRow][newCol];
        if (!target) {
          moves.push({ from: [row, col], to: [newRow, newCol] });
        } else {
          if ((target === target.toUpperCase()) !== isWhite) {
            moves.push({ from: [row, col], to: [newRow, newCol], capturedPiece: target });
          }
          break;
        }
      }
    }
    
    return moves;
  }

  getKnightMoves(board, row, col, isWhite) {
    const moves = [];
    const knightMoves = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    
    for (const [dx, dy] of knightMoves) {
      const newRow = row + dx;
      const newCol = col + dy;
      
      if (this.isValidSquare(newRow, newCol)) {
        const target = board[newRow][newCol];
        if (!target || (target === target.toUpperCase()) !== isWhite) {
          moves.push({ from: [row, col], to: [newRow, newCol], capturedPiece: target });
        }
      }
    }
    
    return moves;
  }

  getBishopMoves(board, row, col, isWhite) {
    const moves = [];
    const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    
    for (const [dx, dy] of directions) {
      for (let i = 1; i < 8; i++) {
        const newRow = row + dx * i;
        const newCol = col + dy * i;
        
        if (!this.isValidSquare(newRow, newCol)) break;
        
        const target = board[newRow][newCol];
        if (!target) {
          moves.push({ from: [row, col], to: [newRow, newCol] });
        } else {
          if ((target === target.toUpperCase()) !== isWhite) {
            moves.push({ from: [row, col], to: [newRow, newCol], capturedPiece: target });
          }
          break;
        }
      }
    }
    
    return moves;
  }

  getQueenMoves(board, row, col, isWhite) {
    return [
      ...this.getRookMoves(board, row, col, isWhite),
      ...this.getBishopMoves(board, row, col, isWhite)
    ];
  }

  getKingMoves(board, row, col, isWhite) {
    const moves = [];
    const kingMoves = [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1],           [0, 1],
      [1, -1],  [1, 0],  [1, 1]
    ];
    
    for (const [dx, dy] of kingMoves) {
      const newRow = row + dx;
      const newCol = col + dy;
      
      if (this.isValidSquare(newRow, newCol)) {
        const target = board[newRow][newCol];
        if (!target) {
          moves.push({ from: [row, col], to: [newRow, newCol] });
        } else if ((target === target.toUpperCase()) !== isWhite) {
          moves.push({ from: [row, col], to: [newRow, newCol], capturedPiece: target });
        }
      }
    }
    
    return moves;
  }

  // Genera movimientos y filtra los que dejan al propio rey en jaque
  getPieceMovesWithValidation(board, row, col) {
    const piece = board[row][col];
    if (!piece) return [];
    const isWhite = piece === piece.toUpperCase();
    const candidates = this.getPieceMoves(board, row, col, isWhite);
    const legal = [];
    for (const move of candidates) {
      const newBoard = this.makeMove(board, move);
      if (!this.isKingInCheck(newBoard, isWhite)) {
        legal.push(move);
      }
    }
    return legal;
  }

  // Encuentra la posición del rey de un bando
  findKingPosition(board, isWhite) {
    const kingChar = isWhite ? 'K' : 'k';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === kingChar) return [r, c];
      }
    }
    return null;
  }

  // Verifica si una casilla está atacada por el bando indicado
  isSquareAttacked(board, row, col, byWhite) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && (piece === piece.toUpperCase()) === byWhite) {
          const attacks = this.getPieceAttackMoves(board, r, c, byWhite);
          for (const [ar, ac] of attacks) {
            if (ar === row && ac === col) return true;
          }
        }
      }
    }
    return false;
  }

  // Similar a getPieceMoves pero para ataques (peones usan solo diagonales)
  getPieceAttackMoves(board, row, col, isWhite) {
    const piece = board[row][col].toLowerCase();
    if (piece === 'p') {
      const dir = isWhite ? -1 : 1;
      const res = [];
      for (const dx of [-1, 1]) {
        const r = row + dir;
        const c = col + dx;
        if (this.isValidSquare(r, c)) res.push([r, c]);
      }
      return res;
    }
    // Para otras piezas podemos reutilizar los destinos de movimientos
    const moves = this.getPieceMoves(board, row, col, isWhite);
    return moves.map(m => m.to);
  }

  // ¿El rey del bando indicado está en jaque?
  isKingInCheck(board, isWhite) {
    const kingPos = this.findKingPosition(board, isWhite);
    if (!kingPos) return false;
    const [kr, kc] = kingPos;
    return this.isSquareAttacked(board, kr, kc, !isWhite);
  }

  // ¿Jaque mate para el bando al que le toca?
  isCheckmate(board, isWhiteToMove) {
    if (!this.isKingInCheck(board, isWhiteToMove)) return false;
    const moves = this.getAllPossibleMoves(board, isWhiteToMove);
    return moves.length === 0;
  }

  // Convierte una cadena tipo 'e2e4' a {from:[6,4], to:[4,4]}
  parseMoveString(moveStr) {
    if (typeof moveStr !== 'string' || moveStr.length < 4) return null;
    const fileToCol = ch => ch.charCodeAt(0) - 'a'.charCodeAt(0);
    const rankToRow = d => 8 - parseInt(d, 10);
    const fromCol = fileToCol(moveStr[0]);
    const fromRow = rankToRow(moveStr[1]);
    const toCol = fileToCol(moveStr[2]);
    const toRow = rankToRow(moveStr[3]);
    if (!this.isValidSquare(fromRow, fromCol) || !this.isValidSquare(toRow, toCol)) return null;
    return { from: [fromRow, fromCol], to: [toRow, toCol] };
  }

  // Utilidades
  isValidSquare(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
  }

  makeMove(board, move) {
    const newBoard = board.map(row => [...row]);
    const { from, to } = move;
    
    newBoard[to[0]][to[1]] = newBoard[from[0]][from[1]];
    newBoard[from[0]][from[1]] = null;
    
    return newBoard;
  }

  // Movimiento aleatorio como respaldo
  getRandomMove(board, isWhite) {
    const moves = this.getAllPossibleMoves(board, isWhite);
    if (moves.length === 0) return null;
    
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // Cambiar dificultad dinámicamente
  setDifficulty(newDifficulty) {
    this.difficulty = newDifficulty;
  }
}

export default ChessAI;
