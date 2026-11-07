# Art prompts: one object per image

Full-scene edits came out soft (1024 px) and misplaced, so the room keeps its original painting. I erase the old corners in code and place each new object on top as its own sprite. The town is built the same way: a simple ground image plus sprites.

## How to generate

1. **Attach `public/room-overworld.webp` to every prompt** as the style reference.
2. Start each prompt with the **STYLE** block below, then add the object line.
3. Generate **one object per image**, square, as large as Gemini allows.
4. Save each as PNG with the exact filename, put it in a folder `public/sprites-new/`, and tell me. I remove the magenta background, trim and size each sprite.

**STYLE** (paste at the start of every sprite prompt):

```
A single object as a pixel-art game sprite, in exactly the same art style as the attached cozy bedroom image: polished 16-bit pixel art, the same top-down 3/4 camera angle as the furniture in that room, the same warm palette, soft lighting from the top-left, crisp dark outlines. The object is centered, alone, on a plain flat solid magenta background (#FF00FF) with no shadow on the background, no floor, no scenery, no text, no logos, no watermark. The object:
```

---

## Room sprites (13)

| File | Object line (paste after STYLE) |
|---|---|
| `round-rug.png` | a round cream knitted rug, seen from above, soft texture |
| `yarn-basket.png` | a wicker basket overflowing with colourful balls of yarn and two crochet hooks |
| `crochet-stool.png` | a small wooden stool with a half-finished striped crocheted scarf draped over it, a yarn ball on the floor next to it |
| `ring-light.png` | a ring light on a tall tripod with a smartphone mounted in the middle of the ring, the ring glowing softly |
| `camera-table.png` | a small wooden side table with a camera and a spare lens on top |
| `record-cabinet.png` | a low wooden cabinet with a turntable record player on top and a pair of headphones beside it |
| `vinyl-shelf.png` | a small wooden shelf packed with vinyl records |
| `guitar-stand.png` | an acoustic guitar standing upright on a guitar stand |
| `speaker.png` | one small wooden bookshelf speaker |
| `tv-console.png` | a wide TV on a low media console, a game console and two controllers on the console, a soft purple LED glow behind the TV, the TV screen dark |
| `gaming-chair.png` | a black gaming chair seen from behind, facing up toward a TV |
| `pink-plush.png` | a small round pink plush toy of an original cute cat-like creature with big blue eyes and a long thin tail |
| `doormat.png` | a small woven doormat, seen from above |

## Town sprites (14)

| File | Object line (paste after STYLE) |
|---|---|
| `house-front.png` | the front of a cosy two-storey Indian house, seen from the front and slightly above, a wooden front door at the bottom centre, warm windows, a potted plant by the door |
| `chai-stall.png` | a small street chai and snacks stall with a striped awning, a counter with kettles and glasses, three plastic stools in front |
| `quest-board.png` | a wooden notice board on two posts with a few pinned papers (no readable text) |
| `mailbox.png` | a red post box on a short pole |
| `pullup-bars.png` | an outdoor calisthenics pull-up bar frame, metal, on a small rubber mat |
| `parallel-bars.png` | outdoor parallel dip bars, metal, on a small rubber mat |
| `boulder.png` | a large climbing boulder with colourful climbing holds and a crash pad at its base |
| `rooftop-bench.png` | a wooden two-seater bench with string lights above it on two poles |
| `goal.png` | a small white football goal with a net, seen from the front and slightly above |
| `street-lamp.png` | an old-fashioned street lamp, lamp lit warm |
| `tree.png` | a round leafy green tree |
| `bush.png` | a small round green bush with a few flowers |
| `flowers.png` | a small patch of colourful flowers |
| `fence.png` | one short section of a low wooden fence |

## Town ground (1 image, not a sprite)

`town-ground.png`. Use the STYLE block **without** the "single object" and magenta parts:

```
A top-down pixel-art ground map in exactly the same art style and warm palette as the attached cozy bedroom image. Wide landscape image, 16:9. Only ground, nothing standing on it: soft green grass everywhere; a warm stone path running left to right across the upper middle; a second stone path going down from it in the middle to the bottom edge; on the right half, a small football pitch drawn on the grass with white lines and a centre circle; in the bottom-left, a rectangle of dark rubber flooring for an outdoor gym. No buildings, no trees, no objects, no people, no text.
```

---

## Night

No night images are needed. Night (7 pm to 6 am, visitor's clock) is a lighting overlay in code, so day and night always match.
