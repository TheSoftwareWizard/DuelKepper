import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type MessageEditOptions,
} from 'discord.js';
import type { DuelState } from '../types/duel';

const DEFAULT_LP = 8000;

export function buildDuelMessage(state: DuelState): MessageEditOptions {
  const lastActionText = state.lastActionUserId
    ? `Last action by <@${state.lastActionUserId}>`
    : '—';

  const finished = state.lp1 <= 0 || state.lp2 <= 0;
  const winnerUser =
    state.lp1 <= 0 && state.lp2 <= 0
      ? null
      : state.lp1 <= 0
        ? state.player2
        : state.lp2 <= 0
          ? state.player1
          : null;

  const p1Name = state.player1.displayName;
  const p2Name = state.player2.displayName;

  const embed = new EmbedBuilder()
    .setColor(finished ? 0x57f287 : 0x1a5fb4)
    .setTitle('⚔️ Duel — Life Points')
    .setDescription(
      finished && winnerUser
        ? `**The duel has ended.**\n\n🏆 **${winnerUser.displayName} wins the duel!**`
        : '**Status:** Duel in progress'
    )
    .addFields(
      {
        name: `${p1Name} (P1)`,
        value: `**${state.lp1}** LP`,
        inline: true,
      },
      {
        name: `${p2Name} (P2)`,
        value: `**${state.lp2}** LP`,
        inline: true,
      },
      { name: '\u200b', value: '\u200b', inline: true },
      ...(finished && winnerUser
        ? [
            {
              name: '🏆 Winner',
              value: `${winnerUser.displayName} wins with **${winnerUser === state.player1 ? state.lp1 : state.lp2}** LP remaining.`,
              inline: false,
            },
          ]
        : []),
      {
        name: 'How to use the buttons',
        value: `⬆️ **Top row** → modifies **${p1Name}**'s LP (P1).\n⬇️ **Middle row** → modifies **${p2Name}**'s LP (P2).\n**Custom P1 / P2** = custom amount. **UNDO** = revert last change.`,
        inline: false,
      },
      {
        name: 'Last action',
        value: lastActionText,
        inline: false,
      }
    )
    .setFooter({ text: 'P1 = player 1 · P2 = player 2' })
    .setTimestamp();

  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId('lp_1_-1000').setLabel('-1000 P1').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('lp_1_-500').setLabel('-500 P1').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('lp_1_-100').setLabel('-100 P1').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('lp_1_100').setLabel('+100 P1').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('lp_1_500').setLabel('+500 P1').setStyle(ButtonStyle.Success)
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId('lp_2_-1000').setLabel('-1000 P2').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('lp_2_-500').setLabel('-500 P2').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('lp_2_-100').setLabel('-100 P2').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('lp_2_100').setLabel('+100 P2').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('lp_2_500').setLabel('+500 P2').setStyle(ButtonStyle.Success)
  );

  const rowCustomUndo = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId('lp_custom_1').setLabel('Custom P1').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('lp_custom_2').setLabel('Custom P2').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('lp_undo').setLabel('UNDO').setStyle(ButtonStyle.Primary)
  );

  return {
    embeds: [embed],
    components: [row1, row2, rowCustomUndo],
  };
}

export function createInitialState(
  guildId: string,
  channelId: string,
  messageId: string,
  player1: import('discord.js').User,
  player2: import('discord.js').User,
  initialLp: number = DEFAULT_LP
): DuelState {
  return {
    guildId,
    channelId,
    messageId,
    player1,
    player2,
    lp1: initialLp,
    lp2: initialLp,
    history: [],
    lastActionUserId: null,
  };
}
