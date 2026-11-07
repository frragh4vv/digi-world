# Art prompts: room + town, day and night

Paste these into Gemini one at a time. **Attach `public/room-overworld.webp` to every prompt** as the style reference.

## Rules for every image

- Size: **1376 × 768 px** (the same as `room-overworld.webp`). Ask Gemini to "keep exactly 1376x768".
- Same art style as the attached room: polished 16-bit pixel art, a top-down 3/4 view, warm wood tones, soft lighting, crisp outlines.
- No text, no logos, no club crests, no real people's faces, no watermark.
- Make the **night** version by editing the **day** image you already made, never from scratch. Only the lighting may change. If anything moves, the walls and spots won't line up in the game.
- Save each image as WebP (PNG is fine too; I'll convert it) using the exact filename given. Put it in `public/`.

The game lays a 20 × 15 grid over each image, so one grid cell is about 69 × 51 px. Where things go matters. Keep the positions below.

---

## 1. Room, day: `room-day.webp`

**Attach:** `public/room-overworld.webp`

```
Edit the attached pixel-art bedroom. Keep the canvas exactly 1376x768, the same camera angle, the same art style, and keep EVERYTHING in the top two thirds unchanged: the bed, kitchen and fridge, portrait wall, bookshelves, desk with three monitors and chair, rug, anime lounge with beanbags, sofa and side table.

Change only these areas:

1. Left wall strip (the climbing holds along the far left edge): replace the climbing holds with a plain wall with a few small framed photos and a tall plant at the bottom.

2. Bottom-left corner (the green campsite with tents, sleeping bags and campfire): turn it into a cosy CRAFT + CREATOR corner on a soft round rug: a wicker basket overflowing with colourful yarn balls and crochet hooks, a half-finished crocheted scarf draped over a small stool, a ring light on a tripod with a phone mounted on it, and a small desk with a camera.

3. Bottom-middle (the grey garage with the red motorcycle, tool chest and tyres): turn it into a MUSIC corner: a record player on a low wooden cabinet, a shelf of vinyl records, an acoustic guitar on a stand, two small speakers, a pair of headphones, and warm fairy lights on the wall above.

4. Bottom-right (the green football turf with the goal and net): turn it into a GAMING corner: a big TV on a low stand with a game console, two controllers, a phone on a charging stand, a gaming chair and a beanbag, an LED strip glowing behind the TV, and a small poster of a generic football video game (no logos, no text).

5. Add a small round PINK PLUSH TOY of an original cute cat-like creature with big blue eyes and a long thin tail, sitting on top of the anime lounge bookshelf (top-right area).

6. Add a wooden DOOR in the bottom wall, centred horizontally between the craft corner and the music corner (around x = 480 to 550 px), with a small doormat in front of it inside the room.

Keep the floor wood, lighting and colours consistent with the rest of the room. No text, no logos.
```

## 2. Room, night: `room-night.webp`

**Attach:** your `room-day.webp`

```
Edit the attached pixel-art bedroom image. Keep the canvas exactly 1376x768 and keep every object, wall and piece of furniture in exactly the same position and shape. Change only the lighting to late night: deep blue moonlit ambience over the whole room, the three monitors glowing cyan, the TV LED strip glowing purple, the fairy lights in the music corner glowing warm, the ring light switched off, the kitchen dark, a warm desk lamp pool of light near the desk, and a few soft light rays. Same pixel-art style. No text.
```

---

## 3. Town, day: `town-day.webp`

**Attach:** `public/room-overworld.webp` (for style only)

```
Create a top-down 3/4 view pixel-art TOWN map in exactly the same art style, palette quality, outline weight and lighting as the attached bedroom image. Canvas exactly 1376x768. Sunny late afternoon, an Indian neighbourhood feel: warm, cosy and lived-in. No text, no logos, no people.

Layout (positions matter):
- Whole map bordered by trees and low walls so it reads as a closed area.
- TOP-LEFT: the front of a cosy two-storey house with a wooden front door at the bottom centre of the house, a potted plant, and a red motorcycle parked beside the door.
- TOP-MIDDLE: a small rooftop terrace reachable by an outside staircase, with one wooden bench with space for two, string lights, and a few potted plants.
- TOP-RIGHT and RIGHT HALF: a small neighbourhood football pitch with white lines, two small goals, a low fence and one bench beside it. Red and dark blue bunting along the fence (no crests, no logos).
- CENTRE: a street-food / chai stall with a striped awning, a counter with kettles, and plastic stools around it, where friends would hang out.
- CENTRE-LEFT: a wooden quest notice board on two posts with a few pinned papers (no readable text), and a red mailbox next to it.
- BOTTOM-LEFT: an outdoor calisthenics park on rubber flooring: pull-up bars, parallel bars and monkey bars, plus one large climbing boulder with coloured holds and a crash pad.
- BOTTOM-MIDDLE: a paved path entrance leading off the map.
- Paths of warm stone connecting all areas; grass, flowers and a couple of street lamps.
Same pixel-art style as the attached room. No text, no logos, no people.
```

## 4. Town, night: `town-night.webp`

**Attach:** your `town-day.webp`

```
Edit the attached pixel-art town image. Keep the canvas exactly 1376x768 and keep every building, path, tree and object in exactly the same position and shape. Change only the lighting to a calm night: dark blue sky tint over the whole map, street lamps glowing warm with soft pools of light, the rooftop string lights glowing, the house windows lit warm yellow, the chai stall shut with its awning down and one small lantern on, the football pitch dark with faint lines, and a few stars and fireflies. Quiet and a little lonely, but cosy. Same pixel-art style. No text.
```

---

## After generating

Drop the files in `public/` with the names above, then tell me. I'll convert them, map the walls and spots on the new images, and switch day and night based on the visitor's local time (night from 7 pm to 6 am).
