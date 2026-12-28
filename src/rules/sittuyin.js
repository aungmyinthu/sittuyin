import { METRIC } from '../core/config.js?v=my7ooznw';

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

// Classic Burmese Sittuyin opening formations (coordinates relative to Red; mirrored for Black)
export const CLASSIC_FORMATIONS = {
  'myin-set': {
    id: 'myin-set',
    nameEn: 'Myin-set (Horse Formation)',
    nameMm: 'မြင်းစစ် (မြင်းထိုးစစ်)',
    desc: 'Balanced offensive cavalry formation with Knights supporting center pawns and King shielded.',
    red: [
      { type: 'R', col: 0, row: 0 },
      { type: 'R', col: 7, row: 0 },
      { type: 'K', col: 3, row: 0 },
      { type: 'G', col: 4, row: 1 },
      { type: 'E', col: 2, row: 1 },
      { type: 'E', col: 5, row: 2 },
      { type: 'H', col: 3, row: 1 },
      { type: 'H', col: 6, row: 2 }
    ]
  },
  'min-gyi-pone': {
    id: 'min-gyi-pone',
    nameEn: 'Min-gyi-pone (Hidden King)',
    nameMm: 'မင်းကြီးပုန်း (ဘုရင်လုံခြုံစစ်)',
    desc: 'Defensive citadel tucking the King safely on the flank behind Elephants and General.',
    red: [
      { type: 'R', col: 0, row: 0 },
      { type: 'R', col: 5, row: 0 },
      { type: 'K', col: 7, row: 1 },
      { type: 'G', col: 6, row: 1 },
      { type: 'E', col: 6, row: 2 },
      { type: 'E', col: 3, row: 1 },
      { type: 'H', col: 2, row: 1 },
      { type: 'H', col: 4, row: 2 }
    ]
  },
  'sin-set': {
    id: 'sin-set',
    nameEn: 'Sin-set (War Elephant Phalanx)',
    nameMm: 'ဆင်စစ် (ဆင်တပ်ဖွဲ့စည်းပုံ)',
    desc: 'Forward Elephant vanguard exerting early diagonal pressure along the Sit-ke lines.',
    red: [
      { type: 'R', col: 1, row: 0 },
      { type: 'R', col: 6, row: 0 },
      { type: 'K', col: 4, row: 0 },
      { type: 'G', col: 3, row: 1 },
      { type: 'E', col: 4, row: 2 },
      { type: 'E', col: 5, row: 2 },
      { type: 'H', col: 2, row: 1 },
      { type: 'H', col: 6, row: 1 }
    ]
  },
  'yata-set': {
    id: 'yata-set',
    nameEn: 'Yata-set (Chariot Vanguard)',
    nameMm: 'ရထားစစ် (ရထားတွဲထိုးစစ်)',
    desc: 'Centralized twin Chariots poised to dominate open files with Horse & Elephant wing support.',
    red: [
      { type: 'R', col: 2, row: 0 },
      { type: 'R', col: 5, row: 0 },
      { type: 'K', col: 3, row: 0 },
      { type: 'G', col: 4, row: 1 },
      { type: 'E', col: 3, row: 1 },
      { type: 'E', col: 5, row: 2 },
      { type: 'H', col: 1, row: 1 },
      { type: 'H', col: 6, row: 2 }
    ]
  },
  'sit-ke-set': {
    id: 'sit-ke-set',
    nameEn: 'Sit-ke-set (General Center)',
    nameMm: 'စစ်ကဲစစ် (အလယ်ဗဟိုစစ်)',
    desc: 'Forward General commanding the central X-diagonals flanked by twin Elephants and Horses.',
    red: [
      { type: 'R', col: 0, row: 0 },
      { type: 'R', col: 7, row: 0 },
      { type: 'K', col: 4, row: 0 },
      { type: 'G', col: 4, row: 2 },
      { type: 'E', col: 3, row: 1 },
      { type: 'E', col: 5, row: 1 },
      { type: 'H', col: 2, row: 1 },
      { type: 'H', col: 6, row: 1 }
    ]
  },
  'shwe-nan-taw': {
    id: 'shwe-nan-taw',
    nameEn: 'Shwe-nan-taw (Royal Palace Citadel)',
    nameMm: 'ရွှေနန်းတော် (နန်းတွင်းခံစစ်)',
    desc: 'Deep fortress shielding the King on the right wing behind General, Elephants, and corner Chariot.',
    red: [
      { type: 'R', col: 1, row: 0 },
      { type: 'R', col: 7, row: 0 },
      { type: 'K', col: 6, row: 0 },
      { type: 'G', col: 5, row: 1 },
      { type: 'E', col: 6, row: 1 },
      { type: 'E', col: 4, row: 1 },
      { type: 'H', col: 3, row: 1 },
      { type: 'H', col: 5, row: 2 }
    ]
  },
  'bagan-htet': {
    id: 'bagan-htet',
    nameEn: 'Bagan-htet (Twin-Wing Assault)',
    nameMm: 'ပုဂံထက် (တောင်ပံနှစ်ဖက်ထိုးစစ်)',
    desc: 'Aggressive dual-flank pressure with King anchored left and fast pieces stacked on both wings.',
    red: [
      { type: 'R', col: 0, row: 0 },
      { type: 'R', col: 6, row: 0 },
      { type: 'K', col: 2, row: 0 },
      { type: 'G', col: 3, row: 1 },
      { type: 'E', col: 1, row: 1 },
      { type: 'E', col: 6, row: 2 },
      { type: 'H', col: 4, row: 2 },
      { type: 'H', col: 5, row: 1 }
    ]
  },
  'inwa-kya': {
    id: 'inwa-kya',
    nameEn: 'Inwa-kya (Balanced Counter)',
    nameMm: 'အင်းဝကျ (ဟန်ချက်ညီတန်ပြန်စစ်)',
    desc: 'Flexible Konbaung-Inwa counter-attacking shell prepared for rapid midfield transitions.',
    red: [
      { type: 'R', col: 2, row: 0 },
      { type: 'R', col: 7, row: 0 },
      { type: 'K', col: 4, row: 0 },
      { type: 'G', col: 3, row: 1 },
      { type: 'E', col: 4, row: 2 },
      { type: 'E', col: 6, row: 1 },
      { type: 'H', col: 1, row: 1 },
      { type: 'H', col: 5, row: 2 }
    ]
  }
};

export function mirrorFormationForBlack(redList) {
  return redList.map((p) => ({
    type: p.type,
    col: 7 - p.col,
    row: 7 - p.row
  }));
}

export function isPromotionSquare(side, col, row) {
  const onDiag = col === row || col + row === 7;
  if (!onDiag) return false;
  return side === 'red' ? row >= 4 : row <= 3;
}

export function sqName(col, row) {
  return `${FILES[col]}${row + 1}`;
}

export function inBounds(col, row) {
  return col >= 0 && col < 8 && row >= 0 && row < 8;
}

export function createEmptyBoard() {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

export function cloneState(state) {
  return {
    phase: state.phase,
    turn: state.turn,
    board: state.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
    captured: {
      red: state.captured.red.map((p) => ({ ...p })),
      black: state.captured.black.map((p) => ({ ...p }))
    },
    setupReserve: {
      red: [...state.setupReserve.red],
      black: [...state.setupReserve.black]
    },
    setupReady: { ...state.setupReady },
    moveHistory: state.moveHistory.map((m) => ({ ...m })),
    lastMove: state.lastMove ? { from: { ...state.lastMove.from }, to: { ...state.lastMove.to } } : null,
    status: state.status,
    winner: state.winner,
    countdown: state.countdown ? { ...state.countdown } : null
  };
}

export function createInitialGameState({ startInSetup = false, redFormation = 'myin-set', blackFormation = 'min-gyi-pone' } = {}) {
  const board = createEmptyBoard();

  // Traditional Sittuyin fixed starting Pawn lines:
  // Red: a3-d3 (row 2, col 0..3) and e4-h4 (row 3, col 4..7)
  // Black: a5-d5 (row 4, col 0..3) and e6-h6 (row 5, col 4..7)
  let redP = 1;
  let blkP = 1;
  for (let col = 0; col < 8; col++) {
    const rRow = col < 4 ? 2 : 3;
    board[rRow][col] = { id: `red_P_${redP++}`, type: 'P', side: 'red' };
    const bRow = col < 4 ? 4 : 5;
    board[bRow][col] = { id: `black_P_${blkP++}`, type: 'P', side: 'black' };
  }

  const state = {
    phase: startInSetup ? 'setup' : 'playing',
    turn: 'red',
    board,
    captured: { red: [], black: [] },
    setupReserve: {
      red: startInSetup ? ['K', 'G', 'E', 'E', 'H', 'H', 'R', 'R'] : [],
      black: startInSetup ? ['K', 'G', 'E', 'E', 'H', 'H', 'R', 'R'] : []
    },
    setupReady: { red: !startInSetup, black: !startInSetup },
    moveHistory: [],
    lastMove: null,
    status: 'active', // 'active' | 'check' | 'checkmate' | 'stalemate' | 'draw-countdown'
    winner: null,
    countdown: null
  };

  if (!startInSetup) {
    applyFormationToState(state, 'red', redFormation);
    applyFormationToState(state, 'black', blackFormation);
  }
  return state;
}

export function clearMajorPiecesForSide(state, side) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = state.board[r][c];
      if (cell && cell.side === side && cell.type !== 'P') {
        state.board[r][c] = null;
      }
    }
  }
  state.setupReserve[side] = ['K', 'G', 'E', 'E', 'H', 'H', 'R', 'R'];
  state.setupReady[side] = false;
}

export function applyFormationToState(state, side, formationIdOrList) {
  clearMajorPiecesForSide(state, side);
  let list;
  if (Array.isArray(formationIdOrList)) {
    list = formationIdOrList;
  } else {
    const f = CLASSIC_FORMATIONS[formationIdOrList] || CLASSIC_FORMATIONS['myin-set'];
    list = side === 'red' ? f.red : mirrorFormationForBlack(f.red);
  }
  const counts = {};
  list.forEach((item) => {
    counts[item.type] = (counts[item.type] || 0) + 1;
    state.board[item.row][item.col] = {
      id: `${side}_${item.type}_${counts[item.type]}`,
      type: item.type,
      side
    };
  });
  state.setupReserve[side] = [];
  state.setupReady[side] = true;
}

export function getValidSetupSquares(state, side, pieceType) {
  const valid = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (state.board[row][col]) continue;
      if (pieceType === 'R') {
        // Traditional rule: Chariots start on back rank
        const backRow = side === 'red' ? 0 : 7;
        if (row !== backRow) continue;
      } else if (side === 'red') {
        const behindPawn = row <= 1 || (row === 2 && col >= 4);
        if (!behindPawn) continue;
      } else {
        const behindPawn = row >= 6 || (row === 5 && col <= 3);
        if (!behindPawn) continue;
      }
      valid.push({ col, row });
    }
  }
  return valid;
}

export function placeSetupPiece(state, side, pieceType, col, row) {
  const idx = state.setupReserve[side].indexOf(pieceType);
  if (idx === -1) return false;
  const valid = getValidSetupSquares(state, side, pieceType);
  if (!valid.some((s) => s.col === col && s.row === row)) return false;

  // Pick first unused numeric suffix so picking up & re-placing pieces never collides IDs
  const usedIds = new Set();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = state.board[r][c];
      if (cell && cell.side === side && cell.type === pieceType) usedIds.add(cell.id);
    }
  }
  let suffix = 1;
  while (usedIds.has(`${side}_${pieceType}_${suffix}`)) suffix++;

  state.board[row][col] = {
    id: `${side}_${pieceType}_${suffix}`,
    type: pieceType,
    side
  };
  state.setupReserve[side].splice(idx, 1);
  if (state.setupReserve[side].length === 0) {
    state.setupReady[side] = true;
  }
  return true;
}

export function removeSetupPiece(state, side, col, row) {
  if (!inBounds(col, row)) return null;
  const cell = state.board[row][col];
  if (!cell || cell.side !== side || cell.type === 'P') return null;
  state.board[row][col] = null;
  state.setupReserve[side].push(cell.type);
  state.setupReady[side] = false;
  return cell.type;
}

export function countPiecesOfType(state, side, type) {
  let count = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = state.board[r][c];
      if (cell && cell.side === side && cell.type === type) count++;
    }
  }
  return count;
}

export function hasGeneral(board, side) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'G') return true;
    }
  }
  return false;
}

export function findKing(board, side) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'K') return { col: c, row: r };
    }
  }
  return null;
}

// Pseudo-legal attack check on target square (col, row) by attackerSide
export function isSquareAttacked(board, targetCol, targetRow, attackerSide) {
  const fwd = attackerSide === 'red' ? 1 : -1;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.side !== attackerSide) continue;
      const dc = targetCol - c;
      const dr = targetRow - r;
      const adc = Math.abs(dc);
      const adr = Math.abs(dr);

      if (p.type === 'K') {
        if (adc <= 1 && adr <= 1 && (adc + adr > 0)) return true;
      } else if (p.type === 'G') {
        if (adc === 1 && adr === 1) return true;
      } else if (p.type === 'E') {
        if ((adc === 1 && adr === 1) || (dc === 0 && dr === fwd)) return true;
      } else if (p.type === 'H') {
        if ((adc === 1 && adr === 2) || (adc === 2 && adr === 1)) return true;
      } else if (p.type === 'P') {
        if (adc === 1 && dr === fwd) return true;
      } else if (p.type === 'R') {
        if (dc === 0 || dr === 0) {
          const sc = Math.sign(dc);
          const sr = Math.sign(dr);
          let cc = c + sc;
          let rr = r + sr;
          let clear = true;
          while (cc !== targetCol || rr !== targetRow) {
            if (board[rr][cc]) { clear = false; break; }
            cc += sc;
            rr += sr;
          }
          if (clear) return true;
        }
      }
    }
  }
  return false;
}

export function isInCheck(board, side) {
  const king = findKing(board, side);
  if (!king) return false;
  const opp = side === 'red' ? 'black' : 'red';
  return isSquareAttacked(board, king.col, king.row, opp);
}

// Generate all pseudo-legal moves for piece at (col, row)
export function generatePseudoMoves(board, col, row) {
  const p = board[row][col];
  if (!p) return [];
  const moves = [];
  const fwd = p.side === 'red' ? 1 : -1;
  const opp = p.side === 'red' ? 'black' : 'red';

  const tryStep = (nc, nr, canCapture = true, mustCapture = false) => {
    if (!inBounds(nc, nr)) return;
    const target = board[nr][nc];
    if (target && target.side === p.side) return;
    if (mustCapture && !target) return;
    if (!canCapture && target) return;
    moves.push({
      from: { col, row },
      to: { col: nc, row: nr },
      piece: p,
      capture: target ? { ...target } : null,
      isPromotion: false
    });
  };

  if (p.type === 'K') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dc === 0 && dr === 0) continue;
        tryStep(col + dc, row + dr);
      }
    }
  } else if (p.type === 'G') {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dc, dr]) => tryStep(col + dc, row + dr));
  } else if (p.type === 'E') {
    // 4 diagonals + 1 straight forward
    [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, fwd]].forEach(([dc, dr]) => tryStep(col + dc, row + dr));
  } else if (p.type === 'H') {
    [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].forEach(([dc, dr]) => tryStep(col + dc, row + dr));
  } else if (p.type === 'R') {
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([sc, sr]) => {
      let nc = col + sc;
      let nr = row + sr;
      while (inBounds(nc, nr)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ from: { col, row }, to: { col: nc, row: nr }, piece: p, capture: null, isPromotion: false });
        } else {
          if (target.side === opp) {
            moves.push({ from: { col, row }, to: { col: nc, row: nr }, piece: p, capture: { ...target }, isPromotion: false });
          }
          break;
        }
        nc += sc;
        nr += sr;
      }
    });
  } else if (p.type === 'P') {
    const canPromote = !hasGeneral(board, p.side);

    // 1 square forward (non-capture)
    if (inBounds(col, row + fwd) && !board[row + fwd][col]) {
      const landsOnPromo = canPromote && isPromotionSquare(p.side, col, row + fwd);
      moves.push({
        from: { col, row },
        to: { col, row: row + fwd },
        piece: p,
        capture: null,
        isPromotion: landsOnPromo
      });
    }

    // 1 square diagonal forward capture
    [-1, 1].forEach((dc) => {
      const nc = col + dc;
      const nr = row + fwd;
      if (inBounds(nc, nr) && board[nr][nc] && board[nr][nc].side === opp) {
        const landsOnPromo = canPromote && isPromotionSquare(p.side, nc, nr);
        moves.push({
          from: { col, row },
          to: { col: nc, row: nr },
          piece: p,
          capture: { ...board[nr][nc] },
          isPromotion: landsOnPromo
        });
      }
    });

    // Traditional Sittuyin promotion while already standing on a Sit-ke promotion square:
    // Promote in place OR promote with a 1-square diagonal step to an empty square
    if (canPromote && isPromotionSquare(p.side, col, row)) {
      moves.push({
        from: { col, row },
        to: { col, row },
        piece: p,
        capture: null,
        isPromotion: true,
        inPlacePromotion: true
      });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dc, dr]) => {
        const nc = col + dc;
        const nr = row + dr;
        if (inBounds(nc, nr) && !board[nr][nc]) {
          moves.push({
            from: { col, row },
            to: { col: nc, row: nr },
            piece: p,
            capture: null,
            isPromotion: true
          });
        }
      });
    }
  }

  return moves;
}

export function getLegalMovesForSquare(state, col, row) {
  const p = state.board[row][col];
  if (!p || p.side !== state.turn) return [];
  const pseudo = generatePseudoMoves(state.board, col, row);
  return pseudo.filter((mv) => {
    const sim = state.board.map((r) => r.slice());
    sim[mv.from.row][mv.from.col] = null;
    sim[mv.to.row][mv.to.col] = mv.isPromotion ? { ...p, type: 'G' } : p;
    return !isInCheck(sim, p.side);
  });
}

export function getAllLegalMoves(state, side = state.turn) {
  const prevTurn = state.turn;
  state.turn = side;
  const all = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.side === side) {
        all.push(...getLegalMovesForSquare(state, c, r));
      }
    }
  }
  state.turn = prevTurn;
  return all;
}

export function formatBurmeseNotation(move, resultingCheck = false, checkmate = false) {
  const pieceType = move.piece?.type || move.pieceType || 'P';
  const spec = METRIC.PIECES[pieceType] || METRIC.PIECES.P;
  const fromStr = sqName(move.from.col, move.from.row);
  const toStr = sqName(move.to.col, move.to.row);
  const capType = move.capture?.type || move.capturedType || null;
  const cap = capType ? ' × ' : ' → ';
  const capName = capType && METRIC.PIECES[capType] ? ` (${METRIC.PIECES[capType].nameMm})` : '';
  const promo = move.isPromotion ? ' (=စစ်ကဲ)' : '';
  const suffix = checkmate ? ' #' : resultingCheck ? ' +' : '';
  return `${spec.nameMm} ${fromStr}${cap}${toStr}${capName}${promo}${suffix}`;
}

function updateEndgameCountdown(state) {
  const countMaterial = (side) => {
    let total = 0;
    const types = new Set();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.side === side) {
          total++;
          types.add(p.type);
        }
      }
    }
    return { total, types };
  };

  const redM = countMaterial('red');
  const blkM = countMaterial('black');

  let defender = null;
  let attacker = null;
  if (redM.total === 1 && blkM.total > 1) { defender = 'red'; attacker = blkM; }
  else if (blkM.total === 1 && redM.total > 1) { defender = 'black'; attacker = redM; }

  if (!defender) {
    state.countdown = null;
    return;
  }

  const limit = attacker.types.has('R') ? 16 : attacker.types.has('E') ? 44 : 64;
  if (!state.countdown || state.countdown.defender !== defender) {
    state.countdown = { defender, remaining: limit, limit };
  } else {
    state.countdown.remaining = Math.max(0, state.countdown.remaining - 1);
  }
}

// Apply a validated move to state and return rich move record
export function applyMove(state, move) {
  const moving = state.board[move.from.row][move.from.col];
  if (!moving) return null;

  const captured = move.inPlacePromotion ? null : state.board[move.to.row][move.to.col];
  state.board[move.from.row][move.from.col] = null;

  const placedPiece = move.isPromotion ? { ...moving, type: 'G' } : moving;
  state.board[move.to.row][move.to.col] = placedPiece;

  if (captured) {
    state.captured[captured.side].push({ ...captured });
  }

  state.lastMove = { from: { ...move.from }, to: { ...move.to } };
  const opp = state.turn === 'red' ? 'black' : 'red';
  state.turn = opp;

  const oppInCheck = isInCheck(state.board, opp);
  const oppMoves = getAllLegalMoves(state, opp);

  updateEndgameCountdown(state);

  let isMate = false;
  if (oppMoves.length === 0) {
    if (oppInCheck) {
      state.status = 'checkmate';
      state.winner = moving.side;
      isMate = true;
    } else {
      state.status = 'stalemate';
      state.winner = 'draw';
    }
  } else if (state.countdown && state.countdown.remaining <= 0) {
    state.status = 'draw-countdown';
    state.winner = 'draw';
  } else if (oppInCheck) {
    state.status = 'check';
  } else {
    state.status = 'active';
  }

  const fullMove = {
    ...move,
    piece: move.piece || { type: moving.type, side: moving.side },
    capture: move.capture || (captured ? { type: captured.type, side: captured.side } : null)
  };
  const record = {
    moveNumber: state.moveHistory.length + 1,
    side: moving.side,
    from: { ...move.from },
    to: { ...move.to },
    pieceType: moving.type,
    capturedType: captured ? captured.type : null,
    isPromotion: Boolean(move.isPromotion),
    notation: formatBurmeseNotation(fullMove, oppInCheck, isMate)
  };
  state.moveHistory.push(record);
  return { record, captured, placedPiece, oppInCheck, isMate };
}

// Create an Endgame Countdown Drill position for Training Mode
export function createEndgameDrillState() {
  const board = createEmptyBoard();
  board[1][3] = { id: 'red_K_1', type: 'K', side: 'red' };
  board[0][0] = { id: 'red_R_1', type: 'R', side: 'red' };
  board[2][4] = { id: 'red_G_1', type: 'G', side: 'red' };
  board[6][4] = { id: 'black_K_1', type: 'K', side: 'black' };
  return {
    phase: 'playing',
    turn: 'red',
    board,
    captured: { red: [], black: [] },
    setupReserve: { red: [], black: [] },
    setupReady: { red: true, black: true },
    moveHistory: [],
    lastMove: null,
    status: 'active',
    winner: null,
    countdown: { defender: 'black', remaining: 16, limit: 16 }
  };
}
