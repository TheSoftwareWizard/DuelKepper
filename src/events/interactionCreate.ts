import {
  type Interaction,
  ModalBuilder,
  TextInputBuilder,
  ActionRowBuilder,
  TextInputStyle,
} from 'discord.js';
import type { DuelState } from '../types/duel';
import { getDuel, setDuel, hasActiveDuel } from '../duel/store';
import { buildDuelMessage } from '../duel/embed';
import { parseButtonId, applyLpChange, applyUndo } from '../duel/actions';
import { handleDuelCommand } from '../commands/duel';

async function announceWinnerIfJustFinished(
  channel: Interaction['channel'],
  previousState: DuelState,
  newState: DuelState
): Promise<void> {
  if (!channel || typeof (channel as { send?: (opts: object) => Promise<unknown> }).send !== 'function') return;
  const hadWinnerBefore = previousState.lp1 <= 0 || previousState.lp2 <= 0;
  const hasWinnerNow = newState.lp1 <= 0 || newState.lp2 <= 0;
  if (hadWinnerBefore || !hasWinnerNow) return;
  const winner =
    newState.lp1 <= 0 ? newState.player2 : newState.lp2 <= 0 ? newState.player1 : null;
  if (!winner) return;
  await (channel as { send: (opts: object) => Promise<unknown> })
    .send({
      content: `🏆 **The duel has ended.** **${winner.displayName}** wins the duel!`,
    })
    .catch(() => {});
}

const LP_BUTTON_PREFIX = 'lp_';
const LP_MODAL_PREFIX = 'lp_modal_';
const LP_AMOUNT_FIELD_ID = 'lp_amount';

function buildCustomLpModal(player: 1 | 2): ModalBuilder {
  const modal = new ModalBuilder()
    .setCustomId(`lp_modal_${player}`)
    .setTitle(`Custom LP — Player ${player}`);
  const input = new TextInputBuilder()
    .setCustomId(LP_AMOUNT_FIELD_ID)
    .setLabel('Amount (- subtracts, + adds)')
    .setPlaceholder('e.g. -500 or 250')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMinLength(1)
    .setMaxLength(8);
  modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
  return modal;
}

export async function handleInteractionCreate(interaction: Interaction): Promise<void> {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === 'duel') {
      await handleDuelCommand(interaction);
    }
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith(LP_MODAL_PREFIX)) {
    const channelId = interaction.channelId;
    if (!channelId) return;
    const duel = getDuel(channelId);
    if (!duel) {
      await interaction.reply({
        content: '❌ There is no active duel in this channel.',
        ephemeral: true,
      }).catch(() => {});
      return;
    }
    const player = parseInt(interaction.customId.replace(LP_MODAL_PREFIX, ''), 10) as 1 | 2;
    if (player !== 1 && player !== 2) return;
    const raw = interaction.fields.getTextInputValue(LP_AMOUNT_FIELD_ID).trim().replace(/\s+/g, '');
    const delta = parseInt(raw, 10);
    if (Number.isNaN(delta)) {
      await interaction.reply({
        content: '❌ Enter a number (e.g. -500 or 250).',
        ephemeral: true,
      }).catch(() => {});
      return;
    }
    const newState = applyLpChange(duel, player, delta, interaction.user.id);
    if (!newState) {
      await interaction.reply({ content: '❌ Could not apply the change.', ephemeral: true }).catch(() => {});
      return;
    }
    setDuel(channelId, newState);
    const msg = await interaction.channel?.messages.fetch(duel.messageId).catch(() => null);
    if (msg) await msg.edit(buildDuelMessage(newState)).catch(() => {});
    await announceWinnerIfJustFinished(interaction.channel, duel, newState);
    await interaction.reply({ content: '✅ LP updated.', ephemeral: true }).catch(() => {});
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith(LP_BUTTON_PREFIX)) {
    const channelId = interaction.channelId;
    if (!channelId) return;

    if (!hasActiveDuel(channelId)) {
      await interaction.reply({
        content: '❌ There is no active duel in this channel. Use `/duel start` to start one.',
        ephemeral: true,
      }).catch(() => {});
      return;
    }

    const duel = getDuel(channelId);
    if (!duel) return;

    if (interaction.customId === 'lp_custom_1' || interaction.customId === 'lp_custom_2') {
      const player = interaction.customId === 'lp_custom_1' ? 1 : 2;
      await interaction.showModal(buildCustomLpModal(player)).catch(() => {});
      return;
    }

    const parsed = parseButtonId(interaction.customId);
    if (!parsed) return;

    let newState: typeof duel | null = null;

    if ('action' in parsed && parsed.action === 'undo') {
      newState = applyUndo(duel);
      if (!newState) {
        await interaction.reply({
          content: 'There is nothing to undo.',
          ephemeral: true,
        }).catch(() => {});
        return;
      }
    } else if ('player' in parsed && 'delta' in parsed) {
      newState = applyLpChange(duel, parsed.player, parsed.delta, interaction.user.id);
    }

    if (!newState) return;

    setDuel(channelId, newState);

    await interaction.deferUpdate().catch(() => {});
    await interaction.message.edit(buildDuelMessage(newState)).catch(() => {});
    await announceWinnerIfJustFinished(interaction.channel, duel, newState);
  }
}
