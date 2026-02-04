# Yu-Gi-Oh LP Bot

Discord bot for tracking Life Points in Yu-Gi-Oh duels (real cards, shared camera). Uses slash commands and buttons instead of an external LP app.

Node 18+, Discord app with token and client ID.

## Setup

Create an application at [discord.com/developers/applications](https://discord.com/developers/applications). In the app: copy **Application ID** (this is `CLIENT_ID`), then under **Bot** create a bot and copy its token (`DISCORD_TOKEN`). Do not commit the token.

Invite the bot: **OAuth2** → **URL Generator**. Scopes: `bot`, `applications.commands`. Permissions: Send Messages, Embed Links, Read Message History, Connect (or Administrator for testing). Open the generated URL and add the bot to your server.

## Install

```bash
cd yugioh
npm install
cp .env.example .env
```

Edit `.env` and set `DISCORD_TOKEN` and `CLIENT_ID`.

```bash
npm run deploy
npm run dev
```

When the bot is online, use `/duel start @player1 @player2` in a channel.

## Commands

- **`/duel start @player1 @player2`** — Starts a duel (8000 LP each). Reply has an embed and buttons. If you’re in a voice channel, the bot joins it.
- **`/duel end`** — Ends the duel, leaves voice, shows summary.

Top row of buttons = P1 LP. Middle row = P2 LP. Custom P1/P2 open a modal for a custom amount. UNDO reverts the last change.

Voice requires Node with `aes-256-gcm` (most installs have it). If voice fails, LP duel and buttons still work.

## Structure

- `src/index.ts` — Client, ready handler, interaction routing
- `src/deploy-commands.ts` — Registers slash commands (run once or after changing commands)
- `src/commands/duel.ts` — `/duel start` and `/duel end`
- `src/events/interactionCreate.ts` — Buttons, modal, winner announcement
- `src/duel/` — Store, embed builder, LP actions, voice join/leave/join sound

State is in memory; restarting the bot drops active duels.

Optional: put `sounds/join.opus` or `sounds/join.mp3` in the project root to play a sound when the bot joins voice. MP3 usually needs FFmpeg. See `sounds/README.md`.
