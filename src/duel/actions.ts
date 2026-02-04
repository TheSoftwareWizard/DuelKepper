import type { DuelState, DuelHistoryEntry } from '../types/duel';

export function parseButtonId(
  customId: string
): { player: 1 | 2; delta: number } | { action: 'undo' } | null {
  if (customId === 'lp_undo') return { action: 'undo' };

  const match = customId.match(/^lp_([12])_(-?\d+)$/);
  if (!match) return null;

  const player = parseInt(match[1], 10) as 1 | 2;
  const delta = parseInt(match[2], 10);
  return { player, delta };
}

export function applyLpChange(
  state: DuelState,
  player: 1 | 2,
  delta: number,
  userId: string
): DuelState | null {
  const entry: DuelHistoryEntry = {
    player,
    lp1: state.lp1,
    lp2: state.lp2,
    userId,
  };

  let newLp1 = state.lp1;
  let newLp2 = state.lp2;

  if (player === 1) {
    newLp1 = Math.max(0, state.lp1 + delta);
  } else {
    newLp2 = Math.max(0, state.lp2 + delta);
  }

  return {
    ...state,
    lp1: newLp1,
    lp2: newLp2,
    history: [...state.history, entry],
    lastActionUserId: userId,
  };
}

export function applyUndo(state: DuelState): DuelState | null {
  if (state.history.length === 0) return null;

  const last = state.history[state.history.length - 1];
  const prev = state.history.length > 1 ? state.history[state.history.length - 2] : null;

  return {
    ...state,
    lp1: last.lp1,
    lp2: last.lp2,
    history: state.history.slice(0, -1),
    lastActionUserId: prev?.userId ?? null,
  };
}
