import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

// Dev server only: lets the MY STUFF editor (src/components/MyStuff.jsx) save to
// public/content.json and public/photos/. The live site has none of this.

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const MAX_BODY = 80 * 1024 * 1024;
const MAX_PHOTO = 4 * 1024 * 1024;
const PHOTO_PATH = /^\/photos\/[0-9a-f-]{36}\.(webp|jpg)$/;

export const FIELDS = {
  scrapbook: ['id', 'type', 'title', 'text', 'lat', 'lon', 'photos'],
  memories: ['id', 'title', 'text', 'photos'],
  fails: ['id', 'title', 'text', 'photos'],
  wins: ['id', 'title', 'text'],
  takes: ['id', 'text'],
  now: ['id', 'title', 'text', 'at'],
  tech: ['id', 'title', 'text'],
  crochet: ['id', 'title', 'text', 'photos'],
  anime: ['id', 'title', 'status', 'text'],
  stories: ['id', 'spot', 'text'],
};

const isWebp = (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP';
const isJpeg = (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

// Checks the whole document and writes it. Photos arrive as data: URLs and become files.
export function saveContent(publicDir, input) {
  const photosDir = path.join(publicDir, 'photos');
  const files = [];
  const photo = (p) => {
    if (typeof p !== 'string') throw new Error('Bad photo');
    if (!p.startsWith('data:')) {
      // a file uploaded earlier, or one of the pictures that came with the site
      if (!PHOTO_PATH.test(p) && !/^\/[\w-]+\.webp$/.test(p)) throw new Error('Bad photo path');
      return p;
    }
    const bytes = Buffer.from(p.slice(p.indexOf(',') + 1), 'base64');
    const ext = isWebp(bytes) ? 'webp' : isJpeg(bytes) ? 'jpg' : null;
    if (!ext || bytes.length > MAX_PHOTO) throw new Error('Photos must be images under 4 MB');
    const name = `${randomUUID()}.${ext}`;
    files.push([path.join(photosDir, name), bytes]);
    return `/photos/${name}`;
  };
  const content = {};
  for (const [list, fields] of Object.entries(FIELDS)) {
    if (!Array.isArray(input?.[list])) throw new Error(`Missing list: ${list}`);
    content[list] = input[list].map((item) => Object.fromEntries(fields.map((f) => (
      f === 'photos' ? [f, (item.photos || []).slice(0, 30).map(photo)] : [f, String(item[f] ?? '').trim().slice(0, 3000)]
    ))));
  }
  fs.mkdirSync(photosDir, { recursive: true });
  for (const [file, bytes] of files) fs.writeFileSync(file, bytes);
  const target = path.join(publicDir, 'content.json');
  fs.writeFileSync(`${target}.tmp`, `${JSON.stringify(content, null, 2)}\n`);
  fs.renameSync(`${target}.tmp`, target);
  // A photo taken out of every entry must not stay public
  const used = new Set(Object.values(content).flat().flatMap((e) => e.photos || []));
  for (const name of fs.readdirSync(photosDir)) {
    if (PHOTO_PATH.test(`/photos/${name}`) && !used.has(`/photos/${name}`)) fs.unlinkSync(path.join(photosDir, name));
  }
  return content;
}

export default function myStuff() {
  return {
    name: 'my-stuff-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__my-stuff', (req, res) => {
        const reply = (status, body) => {
          res.statusCode = status;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify(body));
        };
        // Only this computer, and only the game's own page (the custom header
        // keeps other websites open in the same browser from posting here)
        const host = (req.headers.host || '').replace(/:\d+$/, '');
        const own = !req.headers.origin || req.headers.origin === `http://${req.headers.host}`;
        if (!LOOPBACK.has(req.socket.remoteAddress) || !['localhost', '127.0.0.1', '[::1]'].includes(host)
          || !own || req.headers['x-my-stuff'] !== '1') return reply(403, { error: 'Not allowed' });
        if (req.method !== 'POST') return reply(405, { error: 'POST only' });
        const chunks = [];
        let size = 0;
        req.on('data', (c) => {
          size += c.length;
          if (size > MAX_BODY) { chunks.length = 0; return; }
          chunks.push(c);
        });
        req.on('end', () => {
          if (size > MAX_BODY) return reply(413, { error: 'Too much at once. Save fewer photos at a time.' });
          try { reply(200, saveContent(server.config.publicDir, JSON.parse(Buffer.concat(chunks).toString('utf8')))); }
          catch (err) { reply(400, { error: err.message }); }
        });
      });
    },
  };
}
