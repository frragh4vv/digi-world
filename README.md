# 🏡 Raghav's Digital World

A tiny **retro-RPG corner of the internet** — a personal site shaped like a 16-bit handheld game.
Instead of a résumé, you walk a pixel avatar around a cozy bedroom overworld and discover my
interests by inspecting the things in the room: a bouldering wall, a manga pedestal, a travel
diary, a soccer pitch, a dev command-deck, and more.

Think *"about me"* meets *Stardew Valley* meets a Game Boy.

![Raghav's Digital World](public/og-image.png)

### 🎯 Final Design Goal (1:1 Reference Layout)
![Final Design Goal](reference-design.jpg)


---

## ✨ Features

- **Character creator** — name your explorer, pick gender/hair, face style, skin tone, and outfit colors with a live animated sprite preview.
- **Top-down overworld** — smooth WASD/arrow movement, tile collision, and dynamic Y-sorting, all rendered inside a CRT-style handheld console.
- **3D view** — switch the world to a Pokémon-style 3D camera, indoors and in town (three.js, loaded only when used).
- **Interactive landmarks** — every corner of the room reveals a slice of my life and gear.
- **Map on the wall** — a pin per trip with its photos and story, and hollow pins for places still to see.
- **Sunset beach** — right of town, always golden hour: Raghav on the rocks with a quote for the sun, a bhutta and kacchi kairi stall, a Town Hall made of sand and a ship to abroad that is closed for financial reasons.
- **The human bits** — a box of random memories, a wall of failure, a jar of hot takes, a live "now" sticky note, and a trophy with the name of everyone who beat Raghav on Real Life.
- **Side quests** — 22 small ones across the room, the town and the beach, two of them secret, with a counter on screen, a log on `Q` and a done screen for each.
- **Raghav's tour** — new visitors get a short introduction, then Raghav walks them from thing to thing explaining all of it. "Faltu gyaan mat de" (or `H`) turns him off. Stops and lines live in `src/guide.js`.
- **Music** — a tune per place, played live with Web Audio (`src/music.js`). On by default; `M` or the SOUND button mutes it.
- **Saved characters** — no email or password. This browser remembers you, and signing the guestbook gives a save code that brings your character and quests back on any device.
- **Go to** — a travel menu straight to the room, B-Town or the beach, in 2D and 3D.
- **Raghav himself** — keeps Indian hours, notices you, pets the cat, remembers returning visitors, and chats using what he wrote in MY STUFF.
- **Photo albums** — a trek log at the campfire, football photos at the pitchside bench and a crochet basket.
- **Mini-games:**
  - 🧗 **Bouldering QTE** — a reflex climbing challenge on the gym wall.
  - ⚽ **1v1 Soccer** — score against a goalie/AI in a stadium overlay.
  - 🚲 **Bike race** — lap-time time-trials against an AI rider.
  - 🕹️ **Manga trivia arcade** — test your weeb lore for a streak badge.
- **RPG HUD** — live stats, energy bar, a quest log (main + side quests), equipped loot, and achievement badges.
- **Guestbook** — visitors can leave a retro review with their own custom sprite (shared by everyone, stored in Cloudflare D1).
- **Juice** — chiptune Web-Audio SFX, scanlines, typewriter dialogue, and a secret cheat code.
- **Responsive** — plays on desktop and mobile; the on-screen joystick (a D-pad on PC) and A/B buttons drive everything on touch devices. Phones play sideways only: held upright, the game pauses and asks you to turn it.

## 🎮 Controls

| Action | Key | Touch |
| --- | --- | --- |
| Move | `W A S D` / arrow keys | Joystick: slide to change direction |
| Inspect / interact | `E` | `A` button |
| Close / back | `Esc` / `B` | `B` button |
| 2D / 3D view | `V` | `3D` button |
| Side quests | `Q` | `📜` button |
| Go to a place | `T` | `GO TO` button |
| Secret cheat code | type `wwssadadba` | — |

## 🧰 Tech stack

- [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- [Framer Motion](https://www.framer.com/motion/) for overlay/modal transitions
- Hand-rolled SVG pixel sprites & props (no sprite sheets)
- The Web Audio API for synthesized 8-bit sound effects

## 🚀 Getting started

```bash
npm install      # install dependencies
npm run dev      # start the dev server (http://localhost:5173)
npm run build    # production build → dist/
npm run preview  # preview the production build locally
npm run dev:api  # guestbook API on :8791 (run `npm run build` first, keep it open next to `npm run dev`)
npm run deploy   # build, migrate the database and deploy to Cloudflare
```

## 📖 Guestbook

`worker/index.js` serves `/api/guestbook` from a D1 database (`migrations/`). To take a note off the wall, find its id and hide it:

```bash
npx wrangler d1 execute digi-guestbook --remote --command "SELECT id, name, review FROM guestbook ORDER BY id DESC LIMIT 20"
npx wrangler d1 execute digi-guestbook --remote --command "UPDATE guestbook SET hidden = 1 WHERE id = 123"
```

## ✏️ Adding your own photos and stories

Run `npm run dev` on the computer, enter the room and click **MY STUFF** (bottom left). It has tabs for trips (with a pin on the map), treks and football, memories, failures, hot takes, the "now" note, the anime list, crochet, the tech stack on the PC and short stories for each activity. Everything is saved in `public/content.json` and `public/photos/`, so it goes live with the next deploy. The button and its save endpoint (`tools/my-stuff.js`) are not part of the live site. Photos are shrunk before saving, which also removes their location data.

## 📁 Project structure

```
index.html                  # entry, fonts, favicon, social/SEO meta
public/                     # static images + favicon + OG share card
src/
├─ main.jsx                 # React entry point
├─ App.jsx                  # console chassis, sidebar HUD, inspection modal
├─ index.css                # global retro styling + responsive rules
├─ mapConfig.js             # tilemap, collisions, and interactable objects
└─ components/
   ├─ InteractiveAvatar.jsx # the overworld engine + all mini-games
   ├─ GameStateContext.jsx  # shared game state (stats, quests, guestbook)
   ├─ RPGStats.jsx          # stats / quests / equips HUD panel
   ├─ Sprite.jsx            # directional SVG character sprite
   └─ PixelProp.jsx         # SVG furniture & decorative props
```

---

Built with caffeine and too many side-quests. Press Start. ▶
