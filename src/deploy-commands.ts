import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { duelCommand } from './commands/duel';

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;

if (!token || !clientId) {
  console.error('Missing DISCORD_TOKEN or CLIENT_ID in .env');
  process.exit(1);
}

const commands = [duelCommand.toJSON()];
const rest = new REST().setToken(token);

(async () => {
  try {
    console.log(`Registering ${commands.length} command(s)...`);
    const data = await rest.put(Routes.applicationCommands(clientId), {
      body: commands,
    });
    console.log(`Commands registered: ${(data as unknown[]).length}`);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
