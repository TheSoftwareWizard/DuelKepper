import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  joinVoiceChannel,
  getVoiceConnection,
  createAudioPlayer,
  createAudioResource,
  entersState,
  VoiceConnectionStatus,
} from '@discordjs/voice';
import type { VoiceChannel } from 'discord.js';

const SOUNDS_DIR = path.join(process.cwd(), 'sounds');
const JOIN_SOUND_NAMES = ['join.opus', 'join.mp3'];

function getJoinSoundPath(): string | null {
  for (const name of JOIN_SOUND_NAMES) {
    const filePath = path.join(SOUNDS_DIR, name);
    if (fs.existsSync(filePath)) return filePath;
  }
  return null;
}

export function canJoinVoice(): boolean {
  return crypto.getCiphers().includes('aes-256-gcm');
}

export function joinVoice(channel: VoiceChannel): ReturnType<typeof joinVoiceChannel> {
  return joinVoiceChannel({
    channelId: channel.id,
    guildId: channel.guild.id,
    adapterCreator: channel.guild.voiceAdapterCreator as Parameters<typeof joinVoiceChannel>[0]['adapterCreator'],
  });
}

export async function playJoinSound(guildId: string): Promise<void> {
  const connection = getVoiceConnection(guildId);
  if (!connection) return;

  const soundPath = getJoinSoundPath();
  if (!soundPath) return;

  try {
    await entersState(connection, VoiceConnectionStatus.Ready, 5_000);
    const player = createAudioPlayer();
    const resource = createAudioResource(soundPath);
    player.play(resource);
    connection.subscribe(player);
  } catch {
  }
}

export function leaveVoice(guildId: string): void {
  const connection = getVoiceConnection(guildId);
  if (connection) {
    connection.destroy();
  }
}
