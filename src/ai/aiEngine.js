// Shared Offline AI Engine — Minimax + Alpha-Beta Pruning for Sittuyin (Easy / Medium / Hard)
// Runs inside ai.worker.js AND serves as a 100% reliable fallback for Standalone file:// HTML!

import {
  getAllLegalMoves,
  isInCheck,
  isPromotionSquare,
  hasGeneral
} from '../rules/sittuyin.js?v=my7ov2bx';

const PIECE_VALUES = {
  K: 20000,
  R: 540,
  H: 340,
  E: 290,
  G: 260,
  P: 100
};

function evaluateBoard(board, aiSide) {
  let score = 0;
  const oppSide = aiSide === 'red' ? 'black' : 'red';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      let val = PIECE_VALUES[p.type] || 0;

      const centerBonus = (3.5 - Math.abs(c - 3.5)) * 7 + (3.5 - Math.abs(r - 3.5)) * 7;
      if (p.type === 'H' || p.type === 'E' || p.type === 'G') {
        val += centerBonus;
      } else if (p.type === 'P') {
        const advance = p.side === 'red' ? r : 7 - r;
        val += advance * 14;
        if (isPromotionSquare(p.side, c, r) && !hasGeneral(board, p.side)) {
          val += 85;
        }
      } else if (p.type === 'K') {
        const homeDist = p.side === 'red' ? r : 7 - r;
        val -= homeDist * 10;
      }

      score += p.side === aiSide ? val : -val;
    }
  }

  if (isInCheck(board, oppSide)) score += 28;
  if (isInCheck(board, aiSide)) score -= 28;
  return score;
}

function makeSimState(state, mv) {
  const nextBoard = state.board.map((row) => row.slice());
  const p = nextBoard[mv.from.row][mv.from.col];
  nextBoard[mv.from.row][mv.from.col] = null;
  nextBoard[mv.to.row][mv.to.col] = mv.isPromotion ? { ...p, type: 'G' } : p;
  return {
    board: nextBoard,
    turn: state.turn === 'red' ? 'black' : 'red'
  };
}

function orderMoves(moves) {
  return moves.sort((a, b) => {
    const sa = (a.capture ? PIECE_VALUES[a.capture.type] * 10 : 0) + (a.isPromotion ? 400 : 0);
    const sb = (b.capture ? PIECE_VALUES[b.capture.type] * 10 : 0) + (b.isPromotion ? 400 : 0);
    return sb - sa;
  });
}

function alphabeta(state, depth, alpha, beta, maximizing, aiSide) {
  const moves = getAllLegalMoves(state, state.turn);
  if (moves.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return state.turn === aiSide ? -19000 - depth * 10 : 19000 + depth * 10;
    }
    return 0;
  }
  if (depth === 0) {
    return evaluateBoard(state.board, aiSide);
  }

  orderMoves(moves);

  if (maximizing) {
    let best = -Infinity;
    for (const mv of moves) {
      const next = makeSimState(state, mv);
      const val = alphabeta(next, depth - 1, alpha, beta, false, aiSide);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const mv of moves) {
      const next = makeSimState(state, mv);
      const val = alphabeta(next, depth - 1, alpha, beta, true, aiSide);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseBestMove(state, difficulty = 'medium') {
  const aiSide = state.turn;
  const moves = getAllLegalMoves(state, aiSide);
  if (moves.length === 0) return null;

  if (difficulty === 'easy') {
    if (Math.random() < 0.45) {
      return moves[Math.floor(Math.random() * moves.length)];
    }
  }

  const depth = difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;
  orderMoves(moves);

  let bestScore = -Infinity;
  let bestMoves = [];

  for (const mv of moves) {
    const next = makeSimState(state, mv);
    const score = alphabeta(next, depth - 1, -Infinity, Infinity, false, aiSide);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [mv];
    } else if (score === bestScore) {
      bestMoves.push(mv);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || moves[0];
}
