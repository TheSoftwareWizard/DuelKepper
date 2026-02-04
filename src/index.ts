import 'dotenv/config';
import { Client, Events, GatewayIntentBits } from 'discord.js';
import { handleInteractionCreate } from './events/interactionCreate';

const token = process.env.DISCORD_TOKEN;

if (!token) {
  console.error('Missing DISCORD_TOKEN in .env');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

client.once(Events.ClientReady, (c) => {
  const guilds = c.guilds.cache;
  console.log(`Bot connected as ${c.user.tag}`);
  console.log(`Servers the bot is in: ${guilds.size}`);
  if (guilds.size === 0) {
    console.log('');
    console.log('  The bot is not in any server. To add it:');
    console.log('  1. Open Discord Developer Portal → your application → OAuth2 → URL Generator');
    console.log('  2. Check "bot" and "applications.commands" under SCOPES');
    console.log('  3. Check the permissions you need (e.g. Send Messages, Embed Links)');
    console.log('  4. Copy the generated URL, open it in your browser and select your server');
    console.log('');
  } else {
    guilds.forEach((g) => console.log(`  - ${g.name} (${g.id})`));
  }
});

client.on(Events.InteractionCreate, (interaction) => {
  handleInteractionCreate(interaction).catch((err) => {
    console.error('Interaction error:', err);
  });
});

client.login(token).catch((err) => {
  console.error('Login error:', err);
  process.exit(1);
});
