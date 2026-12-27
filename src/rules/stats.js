// localStorage persistence for Win/Loss/Draw stats and custom Training formations

const STATS_KEY = 'sittuyin_3d_stats_v1';
const SETUPS_KEY = 'sittuyin_3d_custom_setups_v1';

export function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    wins: 0,
    losses: 0,
    draws: 0,
    history: [] // { date, mode, opponent, result, moves }
  };
}

export function recordMatchResult({ mode, opponent, result, moves, moveLog = [] }) {
  const stats = loadStats();
  if (result === 'win') stats.wins++;
  else if (result === 'loss') stats.losses++;
  else stats.draws++;

  stats.history.unshift({
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toLocaleString(),
    mode,
    opponent,
    result,
    moves,
    moveLog: Array.isArray(moveLog) ? moveLog : []
  });
  stats.history = stats.history.slice(0, 30);
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {}
  return stats;
}

export function formatMatchMoveLogTxt(entry) {
  if (!entry) return '';
  const lines = [
    'SITTUYIN (မြန်မာ့စစ်တုရင်) — MATCH MOVE LOG',
    '==================================================',
    `Date:        ${entry.date || 'N/A'}`,
    `Mode:        ${entry.mode || 'N/A'}`,
    `Opponent:    ${entry.opponent || 'N/A'}`,
    `Result:      ${(entry.result || 'draw').toUpperCase()}`,
    `Total Moves: ${entry.moves ?? (entry.moveLog?.length || 0)}`,
    '',
    'MOVE LOG (ကစားကွက် မှတ်တမ်း)',
    '--------------------------------------------------'
  ];
  const log = Array.isArray(entry.moveLog) ? entry.moveLog : [];
  if (!log.length) {
    lines.push('(No detailed moves recorded for this match.)');
  } else {
    log.forEach((m, i) => {
      const num = m.moveNumber ?? (i + 1);
      const sideLbl = m.side === 'red' ? 'Player 1' : 'Player 2';
      lines.push(`${num}. [${sideLbl}] ${m.notation || ''}`);
    });
  }
  lines.push('');
  return lines.join('\r\n');
}

export function resetStats() {
  const fresh = { wins: 0, losses: 0, draws: 0, history: [] };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(fresh));
  } catch {}
  return fresh;
}

export function loadCustomSetups() {
  try {
    const raw = localStorage.getItem(SETUPS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export function saveCustomSetup(name, piecesList) {
  const setups = loadCustomSetups();
  const entry = { id: `custom_${Date.now()}`, name, red: piecesList };
  setups.unshift(entry);
  try {
    localStorage.setItem(SETUPS_KEY, JSON.stringify(setups.slice(0, 12)));
  } catch {}
  return setups;
}
