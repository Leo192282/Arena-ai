import { Chess } from 'chess.js';

// Legal captures, not merely geometric attacks: pinned attackers cannot capture.
// A geometric defender is only a warning heuristic, not an exchange analysis.
export function findThreats(game, color) {
  if (game.isGameOver()) return [];
  const enemy = color === 'w' ? 'b' : 'w';
  const fields = game.fen().split(' ');
  fields[1] = enemy;
  // En-passant rights belong to the actual side to move only.
  if (game.turn() !== enemy) fields[3] = '-';
  let opponent;
  try { opponent = new Chess(fields.join(' ')); } catch { return []; }
  const captures = opponent.moves({ verbose: true }).filter(move => move.captured);
  const threats = [];
  for (const row of game.board()) for (const piece of row) {
    if (!piece || piece.color !== color || piece.type === 'k') continue;
    const attackers = [...new Set(captures.filter(m => {
      if (m.flags.includes('e')) {
        const captured = m.to[0] + String(Number(m.to[1]) + (enemy === 'w' ? -1 : 1));
        return captured === piece.square;
      }
      return m.to === piece.square;
    }).map(m => m.from))];
    if (!attackers.length) continue;
    const guarded = game.attackers(piece.square, color).length > 0;
    threats.push({ square: piece.square, type: piece.type, attackers, guarded,
      severity: piece.type === 'q' ? 'critical' : guarded ? 'guarded' : 'danger' });
  }
  return threats;
}
export function checkedKing(game) {
  if (!game.isCheck()) return null;
  for (const row of game.board()) for (const p of row) {
    if (p && p.type === 'k' && p.color === game.turn()) return p.square;
  }
  return null;
}
