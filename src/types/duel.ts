import type { User } from 'discord.js';

export interface DuelHistoryEntry {
  player: 1 | 2;
  lp1: number;
  lp2: number;
  userId: string;
}

export interface DuelState {
  guildId: string;
  channelId: string;
  messageId: string;
  player1: User;
  player2: User;
  lp1: number;
  lp2: number;
  history: DuelHistoryEntry[];
  lastActionUserId: string | null;
}
