# digi-status: live status bot

A Telegram bot that sets what Raghav is up to right now. The website reads it and shows a "RIGHT NOW" pill. When the status is a trip, Raghav disappears from his room.

It runs on Cloudflare Workers with KV storage: it's always up, has no cold start, and the free plan is enough.

## Commands (owner only)

| Command | What it does |
|---|---|
| `/status` | Pick a preset (football, gaming, trip…), then how long it lasts |
| `/custom <text> [for 3d\|5h]` | Your own text, e.g. `/custom Exploring forts in Jaipur for 3d` |
| `/song <title> \| <link>` | "Now playing" on the site (the link is optional) |
| `/note Watching: Frieren` | Writes a line on the sticky note on the desk. Several lines at once work too; `/note Watching: -` removes one; `/note` alone shows it |
| `/now` | Shows what the site currently shows |
| `/clear`, `/clearsong` | Remove the status or the song |

Anyone else who messages the bot gets a friendly "only Raghav can do this" and nothing changes.

Presets are in `src/presets.js`. Each preset's `place` decides where Raghav appears in the world.

## One-time setup

Run everything from this `bot/` folder.

1. **Create the bot.** In Telegram, message `@BotFather` and send `/newbot`. Copy the token.
2. **Get your Telegram user ID.** Message `@userinfobot` and copy the number it shows.
3. **Log in to Cloudflare:**
   ```bash
   npx wrangler login
   ```
4. **Create the KV store**, then paste the printed `id` into `wrangler.jsonc` in place of `PASTE_KV_NAMESPACE_ID_HERE`:
   ```bash
   npx wrangler kv namespace create STATUS
   ```
5. **In `wrangler.jsonc`**, set `OWNER_ID` to your user ID. Add your live site to `ALLOWED_ORIGINS`, for example `"https://your-site.vercel.app,http://localhost:5199"`.
6. **Add the secrets.** For `WEBHOOK_SECRET`, use any long random string with only letters, numbers, `_` and `-`:
   ```bash
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   ```
   ```bash
   npx wrangler secret put WEBHOOK_SECRET
   ```
7. **Deploy.** Note the `https://digi-status.<you>.workers.dev` URL it prints:
   ```bash
   npm run deploy
   ```
8. **Point Telegram at the Worker.** Replace the three placeholders:
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://digi-status.<you>.workers.dev/telegram/webhook&secret_token=<WEBHOOK_SECRET>"
   ```
9. **Tell the website where the Worker is.** Add this environment variable to the site's host (Vercel, Netlify, etc.) and redeploy the site:
   ```
   VITE_STATUS_URL=https://digi-status.<you>.workers.dev
   ```

Send `/status` to your bot. The site picks up the change within about a minute (KV updates plus a 30-second cache).

## Safety

- The status is **public**. Share what you're doing in general ("Rajasthan trip"), never a live location ("at X café right now").
- Never commit the bot token. It only lives in `wrangler secret`.

## Local development

```bash
npm install
```
```bash
npx wrangler dev --port 8787
```

Put `VITE_STATUS_URL=http://localhost:8787` in the site's `.env.local`. To fake a status without Telegram:

```bash
npx wrangler kv key put --local --binding STATUS status "{\"id\":\"football\",\"emoji\":\"⚽\",\"text\":\"Playing football\",\"place\":\"town-pitch\",\"since\":1793990000000,\"until\":null}"
```

Tests:

```bash
npm test
```
