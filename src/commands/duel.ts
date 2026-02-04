import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  type VoiceChannel,
} from 'discord.js';
import { getDuel, setDuel, deleteDuel, hasActiveDuel } from '../duel/store';
import { buildDuelMessage, createInitialState } from '../duel/embed';
import { canJoinVoice, joinVoice, leaveVoice, playJoinSound } from '../duel/voice';

export const duelCommand = new SlashCommandBuilder()
  .setName('duel')
  .setDescription('Manage Yu-Gi-Oh duels and Life Points')
  .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages)
  .addSubcommand((sub) =>
    sub
      .setName('start')
      .setDescription('Start a duel in the channel')
      .addUserOption((opt) =>
        opt
          .setName('player1')
          .setDescription('Player 1')
          .setRequired(true)
      )
      .addUserOption((opt) =>
        opt
          .setName('player2')
          .setDescription('Player 2')
          .setRequired(true)
      )
  )
  .addSubcommand((sub) =>
    sub.setName('end').setDescription('End the active duel in the channel')
  );

export async function handleDuelCommand(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand();
  const channelId = interaction.channelId;
  const guild = interaction.guild;
  if (!guild) {
    await interaction.reply({
      content: '❌ This command can only be used in a server.',
      ephemeral: true,
    }).catch(() => {});
    return;
  }
  const guildId = guild.id;

  if (sub === 'start') {
    const player1 = interaction.options.getUser('player1', true);
    const player2 = interaction.options.getUser('player2', true);

    if (player1.id === player2.id) {
      await interaction.reply({
        content: '❌ The two players must be different.',
        ephemeral: true,
      });
      return;
    }

    if (hasActiveDuel(channelId)) {
      await interaction.reply({
        content: '❌ There is already an active duel in this channel. Use `/duel end` to end it.',
        ephemeral: true,
      });
      return;
    }

    const duelMessage = buildDuelMessage(
      createInitialState(guildId, channelId, '', player1, player2)
    );
    await interaction.reply({
      embeds: duelMessage.embeds,
      components: duelMessage.components,
    });
    const replyMessage = await interaction.fetchReply();
    const state = createInitialState(guildId, channelId, replyMessage.id, player1, player2);
    setDuel(channelId, state);

    const member = interaction.member;
    if (member && 'voice' in member && member.voice?.channelId && canJoinVoice()) {
      try {
        const voiceChannel = member.voice.channel ?? await guild.channels.fetch(member.voice.channelId);
        if (voiceChannel?.isVoiceBased()) {
          joinVoice(voiceChannel as VoiceChannel);
          playJoinSound(guildId).catch(() => {});
        }
      } catch (err) {
        console.warn('Could not join voice channel:', err instanceof Error ? err.message : err);
      }
    } else if (member && 'voice' in member && member.voice?.channelId && !canJoinVoice()) {
      console.warn(
        'Voice disabled: your Node does not include aes-256-gcm (required for Discord encryption). ' +
          'Update Node or install a build with full OpenSSL. LP duel still works without voice.'
      );
    }
    return;
  }

  if (sub === 'end') {
    const duel = getDuel(channelId);

    if (!duel) {
      await interaction.reply({
        content: '❌ There is no active duel in this channel.',
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    const winner =
      duel.lp1 <= 0 && duel.lp2 <= 0
        ? 'Draw (both at 0 LP)'
        : duel.lp1 <= 0
          ? duel.player2.displayName
          : duel.lp2 <= 0
            ? duel.player1.displayName
            : '— (duel ended without KO)';

    leaveVoice(duel.guildId);
    deleteDuel(channelId);

    await interaction.editReply({
      embeds: [
        {
          color: 0x992d22,
          title: '🏁 Duel ended',
          description: '**Summary**',
          fields: [
            {
              name: `${duel.player1.displayName} (Player 1)`,
              value: `**${duel.lp1}** LP (final)`,
              inline: true,
            },
            {
              name: `${duel.player2.displayName} (Player 2)`,
              value: `**${duel.lp2}** LP (final)`,
              inline: true,
            },
            { name: '\u200b', value: '\u200b', inline: true },
            {
              name: 'Winner',
              value: winner,
              inline: false,
            },
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    });
  }
}
