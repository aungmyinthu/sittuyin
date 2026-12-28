// Offline Web Worker AI — wraps shared chooseBestMove engine for off-thread execution
import { CLASSIC_FORMATIONS, mirrorFormationForBlack } from '../rules/sittuyin.js?v=my7ov2bx';
import { chooseBestMove } from './aiEngine.js?v=my7ov2bx';

self.onmessage = (e) => {
  const { type, state, difficulty, side, requestId } = e.data || {};
  if (type === 'chooseMove') {
    const move = chooseBestMove(state, difficulty);
    self.postMessage({ type: 'bestMove', move, requestId });
  } else if (type === 'chooseSetup') {
    const keys = Object.keys(CLASSIC_FORMATIONS);
    const pick = CLASSIC_FORMATIONS[keys[Math.floor(Math.random() * keys.length)]];
    const formation = side === 'red' ? pick.red : mirrorFormationForBlack(pick.red);
    self.postMessage({ type: 'setupChosen', formation, formationName: pick.nameEn, requestId });
  }
};
