import type { DuelState } from '../types/duel';

const duelsByChannel = new Map<string, DuelState>();

export function getDuel(channelId: string): DuelState | undefined {
  return duelsByChannel.get(channelId);
}

export function setDuel(channelId: string, state: DuelState): void {
  duelsByChannel.set(channelId, state);
}

export function deleteDuel(channelId: string): boolean {
  return duelsByChannel.delete(channelId);
}

export function hasActiveDuel(channelId: string): boolean {
  return duelsByChannel.has(channelId);
}
