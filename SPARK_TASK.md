# Art task: Raghav's Digital World (room + town)

Hand-off brief for an image-generation agent. It covers **every image the game still needs**. Code is not part of this task; Claude wires the images in afterwards.

## What the game is

A personal website played like a GBA-era top-down pixel RPG. Visitors walk Raghav's character around his **room** (who he is at home) and his **town** (what he does outside). It's a "cool corner of the internet" about his personality, not a tech portfolio.

**Raghav's interests,** so the art feels like him:
- **At home:** cooking, PC and mobile gaming (BGMI, Clash Royale, FIFA), anime (Hunter x Hunter is his favourite), Mew plush, music, learning to crochet, making reels, coding.
- **Outside:** football (Barça and Messi fan), calisthenics and random workouts, climbing (tried once, loved it), riding his red motorcycle, roaming with his friends, trips and treks.

## Deliverables

| # | File | What |
|---|---|---|
| 1 | `public/room.webp` | Final room, an edit of the existing draft |
| 2 | `public/town.webp` | The town, one full painted map |
| 3 | `public/og-image.png` | Share card for link previews (optional) |

Night versions are **not** needed. Night is a lighting overlay in code.

## Rules for every image

1. **Style reference:** `design/room-draft.webp`. Match its pixel-art style exactly: polished 16-bit look, the same top-down 3/4 camera, warm palette, soft top-left light, crisp dark outlines.
2. **Size:** 16:9 landscape, **at least 1024 × 572**. 1376 × 768 is preferred.
3. **No text anywhere:** no letters, numbers, signs, labels or logos. Image generators garble text, and garbled text is the #1 thing that looks bad. Posters show only pictures.
4. **No club crests or brand logos.** Barça can appear only as red and dark blue (blaugrana) colours.
5. **Layout positions matter.** The game lays a **20 column × 15 row grid** over each image. Columns are numbered 0–19 left to right and rows 0–14 top to bottom, with cell `(col,row)`. Each object must sit in the cells given below. If it lands elsewhere, the walls and spots won't line up with the art. See `design/room-draft-grid.png` for how the grid sits on an image.
6. **Keep walkable space.** Leave the floor or grass clear wherever no object is listed, so a character can walk between things. Corridors must be at least one cell wide.
7. Deliver **one final image per file**. Generate as many internal attempts as you like.

---

## 1. Room: `public/room.webp`

**Start from `design/room-draft.webp` and edit it.** Keep everything not listed below exactly where it is. The draft is already laid out well. Grid reference: `design/room-draft-grid.png`.

**Changes:**
1. **Poster next to the bed** (cells 13–14, rows 11–13) says "Foretball". Replace it with a football poster that has **no text**: a player mid-kick on a green pitch in red and dark blue.
2. **Labels under the three portraits** on the top wall (cells 10–13, row 1) are garbled. Make them plain blank name plates.
3. **Wall frames** on the slanted left wall: keep them; just make sure none show text.
4. **Optional, only if it stays clean:** move the bed from the middle of the floor (cells 8–12, rows 10–13) to stand against the left part of the bottom wall. If that breaks the rest of the image, leave the bed where it is.

**Keep exactly as in the draft:**
- the door in the top wall (cells 6–7, rows 0–2) and the doormat in front of it
- the music corner with turntable, speakers, guitar, vinyl crate and fairy lights (cells 2–5, rows 0–4)
- the kitchen and fridge (cells 8–11, rows 1–3), the portraits, the bookshelves and the Mew plush on the shelf
- the anime lounge with rug and beanbags (cells 15–18, rows 2–4), and the sofa
- the desk with three monitors on the rug (cells 8–12, rows 5–8)
- the craft and creator corner: rug, yarn basket, stool with scarf, ring light, camera tripod, camera table and plant (cells 1–6, rows 8–14)
- the gaming corner: wall TV with LED glow, gaming chair, beanbags, console table (cells 15–19, rows 7–14)

**Acceptance:**
- Laid over the draft at 50% opacity, all kept objects line up.
- No text anywhere.
- At least 1024 px wide.

---

## 2. Town: `public/town.webp`

One full painted map, in the same style as the room. Sunny late afternoon, a cosy Indian neighbourhood: lived-in and warm. **No people** (characters are drawn by the game).

**Layout** (cells are `col,row`, inclusive ranges):

| Area | Cells | Contents |
|---|---|---|
| Border | row 0, row 14, col 0, col 19 | Trees, hedges and low walls all around, so the map reads as closed. Nothing walkable here. |
| Raghav's house | cols 1–5, rows 1–4 | Front of a cosy two-storey house. **Front door at col 3, row 4** (bottom centre of the house). Warm windows, a potted plant by the door. |
| Motorcycle | col 6, row 4 | His red motorcycle, parked beside the house. |
| Rooftop terrace | cols 7–10, rows 1–3 | A raised terrace on a low building with **stairs down at col 9, row 4**. On top: one wooden two-seater bench under string lights, plus potted plants. |
| Main path | cols 1–18, row 5 | A warm stone path running across the whole map. |
| Football pitch | cols 12–18, rows 1–7 | A small neighbourhood pitch: grass with white lines and a centre circle, small white goals on the left edge (col 12, rows 3–5) and right edge (col 18, rows 3–5), a low fence with red and dark blue bunting, and one bench below it (cols 13–15, row 8). |
| Quest board + mailbox | cols 5–6, rows 7–8; col 7, row 8 | A wooden notice board on two posts with pinned papers (blank, no text), and a red post box next to it. |
| Chai stall | cols 8–11, rows 6–8 | A street chai and snacks stall with a striped awning, kettles and glasses on the counter, and plastic stools in front (row 9). |
| Side path | cols 9–10, rows 6–13 | A stone path going down from the main path to the bottom of the map. |
| Calisthenics park | cols 1–5, rows 9–13 | Dark rubber flooring with a pull-up bar frame (col 2, row 10), parallel bars (col 4, row 10), and **one big climbing boulder** with coloured holds and a crash pad (cols 1–2, rows 11–12). |
| Camp corner | cols 13–17, rows 10–13 | A small grassy clearing with one tent, a campfire ring and a log seat. This is where his trek diary lives. |
| Fill | everywhere else | Grass, flowers, a few bushes and two street lamps (around col 7, row 6 and col 12, row 9). |

**Walkable (must stay clear):**
- the paths
- the grass between areas
- the cell in front of the house door (col 3, row 5)
- the stair cell (col 9, row 4) and the terrace floor around the bench
- the pitch surface inside the lines
- the rubber floor between the bars
- the clearing around the tent and fire

**Acceptance:**
- Each area sits in its cells; check with a 20 × 15 grid overlay.
- The house door sits exactly at col 3, row 4.
- No text, no logos, no people.
- Same style as the room. Side by side they look like one game.

---

## 3. Share card (optional): `public/og-image.png`

1200 × 630. A cropped, slightly zoomed view of the new room, with the bottom third darkened for a title. **Leave the title area empty**: the site adds the text, so the image has none.

---

## Do not

- Edit any code, or any file other than the deliverables above.
- Add text, letters, numbers or logos to any image.
- Change the camera angle or art style between images.
- Generate night versions or separate object sprites. They aren't used.

## Report back

For each deliverable, give:
- the file path and pixel size
- one line on anything that didn't fit the layout table, with the cells it actually landed in
