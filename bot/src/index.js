import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { Bot, InlineKeyboard, webhookCallback } from 'grammy';
import { PRESETS, presetById, DURATIONS, expiryFor, parseCustom, parseNote } from './presets.js';

// Cloudflare Worker for Raghav's live status.
//   POST /telegram/webhook  Telegram updates (owner-only bot)
//   GET  /api/status        public JSON read by the website
//
// Secrets (npx wrangler secret put): TELEGRAM_BOT_TOKEN, WEBHOOK_SECRET
// Vars (wrangler.jsonc): OWNER_ID, ALLOWED_ORIGINS
// KV keys: "status", "song", "note" (the sticky note on his desk), "pending" (half-finished /status flow, 10 min TTL)

const PENDING_TTL = 600;

const kvGet = async (kv, key) => JSON.parse((await kv.get(key)) || 'null');
const kvPut = (kv, key, value, opts) => kv.put(key, JSON.stringify(value), opts);

// Status is dropped once its expiry has passed
function liveStatus(status, now = Date.now()) {
  if (!status) return null;
  if (status.until && status.until <= now) return null;
  return status;
}

function describe(status) {
  if (!status) return 'No status set.';
  const detail = status.detail ? ` — ${status.detail}` : '';
  const until = status.until
    ? `until ${new Date(status.until).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}`
    : 'until you change it';
  return `${status.emoji} ${status.text}${detail}\n(${until})`;
}

const HELP = [
  "Set what you're up to. The website shows it live.",
  '',
  '/status pick a preset',
  '/custom <text> [for 3d|5h] write your own',
  '/song <title> | <link> set now playing (link optional)',
  '/note Watching: Frieren write on the sticky note (one line each)',
  '/note Watching: - rub that line out',
  '/now show what the site shows',
  '/clear remove the status',
  '/clearsong remove the song',
].join('\n');

function presetKeyboard() {
  const kb = new InlineKeyboard();
  PRESETS.forEach((p, i) => {
    kb.text(`${p.emoji} ${p.text}`, `p:${p.id}`);
    if (i % 2 === 1) kb.row();
  });
  return kb;
}

function durationKeyboard() {
  const kb = new InlineKeyboard();
  DURATIONS.forEach((d, i) => {
    kb.text(d.label, `d:${d.id}`);
    if (i % 2 === 1) kb.row();
  });
  return kb;
}

function createBot(env) {
  const bot = new Bot(env.TELEGRAM_BOT_TOKEN);
  const kv = env.STATUS;

  // Owner-only: everyone else gets one friendly line and nothing changes
  bot.use(async (ctx, next) => {
    if (String(ctx.from?.id) !== String(env.OWNER_ID)) {
      if (ctx.message) await ctx.reply("🙂 This bot only takes orders from Raghav. Come say hi in his world instead!");
      if (ctx.callbackQuery) await ctx.answerCallbackQuery();
      return;
    }
    await next();
  });

  bot.command(['start', 'help'], ctx => ctx.reply(HELP));

  bot.command('status', async ctx => {
    await kv.delete('pending');
    await ctx.reply('What are you up to?', { reply_markup: presetKeyboard() });
  });

  bot.callbackQuery(/^p:(.+)$/, async ctx => {
    const preset = presetById(ctx.match[1]);
    await ctx.answerCallbackQuery();
    if (!preset) return;
    await kvPut(kv, 'pending', { presetId: preset.id, awaitingDetail: Boolean(preset.ask) }, { expirationTtl: PENDING_TTL });
    if (preset.ask) {
      await ctx.editMessageText(`${preset.emoji} ${preset.text}\n${preset.ask}`);
    } else {
      await ctx.editMessageText(`${preset.emoji} ${preset.text}\nFor how long?`, { reply_markup: durationKeyboard() });
    }
  });

  bot.callbackQuery(/^d:(.+)$/, async ctx => {
    await ctx.answerCallbackQuery();
    const pending = await kvGet(kv, 'pending');
    const preset = pending && presetById(pending.presetId);
    if (!preset) {
      await ctx.editMessageText('That one timed out. Send /status again.');
      return;
    }
    const status = {
      id: preset.id,
      emoji: preset.emoji,
      text: preset.text,
      detail: pending.detail || null,
      place: preset.place,
      since: Date.now(),
      until: expiryFor(ctx.match[1]),
    };
    await kvPut(kv, 'status', status);
    await kv.delete('pending');
    await ctx.editMessageText(`✅ Live on the site:\n${describe(status)}`);
  });

  bot.command('custom', async ctx => {
    const raw = ctx.match.trim();
    if (!raw) return ctx.reply('Usage: /custom <text> [for 3d|5h]\nExample: /custom Exploring forts in Jaipur for 3d');
    const { text, until } = parseCustom(raw);
    const status = { id: 'custom', emoji: '💬', text: text.slice(0, 120), detail: null, place: 'room', since: Date.now(), until };
    await kvPut(kv, 'status', status);
    await ctx.reply(`✅ Live on the site:\n${describe(status)}`);
  });

  bot.command('song', async ctx => {
    const raw = ctx.match.trim();
    if (!raw) return ctx.reply('Usage: /song <title> | <link>\nExample: /song Kesariya - Arijit Singh | https://open.spotify.com/track/...');
    const [title, link] = raw.split('|').map(s => s.trim());
    const url = link && /^https:\/\//.test(link) ? link : null;
    await kvPut(kv, 'song', { title: title.slice(0, 100), url, since: Date.now() });
    await ctx.reply(`🎵 Now playing on the site: ${title}${url ? '\n' + url : ''}`);
  });

  bot.command('note', async ctx => {
    const old = (await kvGet(kv, 'note'))?.lines || [];
    const show = lines => lines.map(l => `${l.title}: ${l.text}`).join('\n') || '(empty)';
    const raw = ctx.match.trim();
    if (!raw) return ctx.reply(`📝 On the note now:\n${show(old)}\n\nChange it with /note Watching: Frieren`);
    const { lines, error } = parseNote(raw, old);
    if (error) return ctx.reply(error);
    await kvPut(kv, 'note', { lines, since: Date.now() });
    await ctx.reply(`📝 On the note now:\n${show(lines)}`);
  });

  bot.command('now', async ctx => {
    const status = liveStatus(await kvGet(kv, 'status'));
    const song = await kvGet(kv, 'song');
    await ctx.reply(`${describe(status)}${song ? `\n\n🎵 ${song.title}` : ''}`);
  });

  bot.command('clear', async ctx => {
    await kv.delete('status');
    await ctx.reply('🧹 Status cleared.');
  });

  bot.command('clearsong', async ctx => {
    await kv.delete('song');
    await ctx.reply('🧹 Song cleared.');
  });

  // Free text answers the follow-up question of a preset (where to? which game?)
  bot.on('message:text', async ctx => {
    const pending = await kvGet(kv, 'pending');
    if (!pending?.awaitingDetail) return ctx.reply(HELP);
    const preset = presetById(pending.presetId);
    const answer = ctx.message.text.trim();
    const detail = answer === '-' ? null : answer.slice(0, 60);
    await kvPut(kv, 'pending', { presetId: pending.presetId, detail, awaitingDetail: false }, { expirationTtl: PENDING_TTL });
    await ctx.reply(`${preset.emoji} ${preset.text}${detail ? ` — ${detail}` : ''}\nFor how long?`, { reply_markup: durationKeyboard() });
  });

  return bot;
}

// One bot per isolate (grammY calls getMe once, then reuses it)
let cachedBot;
const getBot = (env) => (cachedBot ||= createBot(env));

const app = new Hono();

app.use('/api/*', async (c, next) => {
  const allowed = (c.env.ALLOWED_ORIGINS || '').split(',').map(o => o.trim()).filter(Boolean);
  return cors({ origin: origin => (allowed.includes(origin) ? origin : null), allowMethods: ['GET'] })(c, next);
});

app.get('/api/status', async c => {
  const [status, song, note] = await Promise.all(['status', 'song', 'note'].map(key => kvGet(c.env.STATUS, key)));
  c.header('Cache-Control', 'public, max-age=30');
  return c.json({ status: liveStatus(status), song: song || null, note: note || null });
});

app.post('/telegram/webhook', c => {
  if (!c.env.TELEGRAM_BOT_TOKEN || !c.env.WEBHOOK_SECRET) return c.text('Bot not configured', 503);
  // grammY rejects updates whose secret-token header doesn't match
  return webhookCallback(getBot(c.env), 'hono', { secretToken: c.env.WEBHOOK_SECRET })(c);
});

app.get('/', c => c.text('digi-status is running. Status JSON: /api/status'));

export default app;
