// Map Configurations for 2D RPG Portfolio Game
export const MAP_COLS = 20;
export const MAP_ROWS = 15;

const SOLID_TILES = new Set();

// 1. Borders (Top, Bottom, Left, Right)
for (let c = 0; c < MAP_COLS; c++) {
  SOLID_TILES.add(`${c},0`);          // Top wall
  SOLID_TILES.add(`${c},${MAP_ROWS - 1}`); // Bottom wall baseboard
}
for (let r = 0; r < MAP_ROWS; r++) {
  SOLID_TILES.add(`0,${r}`);          // Left edge wall
  SOLID_TILES.add(`${MAP_COLS - 1},${r}`); // Right wall
}

// 2. Top wall furniture row (tiles 20 to 39: row 1 across the whole room)
for (let c = 0; c < MAP_COLS; c++) {
  SOLID_TILES.add(`${c},1`);
}

// 3. 🧗 Bouldering / Climbing wall along Column 1 (tiles 21, 61..281)
for (let r = 1; r < MAP_ROWS - 1; r++) {
  SOLID_TILES.add(`1,${r}`);
}

// 4. 🛏️ Spawning Bed (cols 1-2, rows 1-3)
SOLID_TILES.add("2,1");
SOLID_TILES.add("2,2");

// Explicit tile accessibility rules per user specifications:
// - Square 41 (col 1, row 2) and square 62 (col 2, row 3) must NOT be blocked
SOLID_TILES.delete("1,2"); // Square 41 accessible
SOLID_TILES.delete("2,3"); // Square 62 accessible

// 5. 🖥️ Command Deck Desk (center: cols 9-11, row 5)
// - Square 108 (col 8, row 5) must be ACCESSIBLE
// - Square 111 (col 11, row 5) must be INACCESSIBLE
SOLID_TILES.delete("8,5"); // Square 108 accessible
SOLID_TILES.add("9,5");    // Square 109 solid
SOLID_TILES.add("10,5");   // Square 110 solid
SOLID_TILES.add("11,5");   // Square 111 INACCESSIBLE

// 6. Interactive Objects
export const INTERACTABLE_OBJECTS = [
  {
    id: "profile",
    title: "Raghav (Developer)",
    desc: "The creator and developer. Chaotic Co-Pilot, builder of this digital overworld.",
    symbol: "🖥️",
    color: "#ff007f",
    cells: [
      { col: 9, row: 6 },
      { col: 9, row: 7 }
    ],
    dialogue: "👋 [Raghav]: Welcome to my overworld base! Feel free to explore every corner, play mini-games, or test my weeb lore!",
    inspectPrompt: "TALK TO RAGHAV"
  },
  {
    id: "bouldering",
    title: "Bouldering & Hangboard Wall",
    desc: "10-foot climbing slab with technical holds and wooden pull-up hangboard for grip conditioning.",
    symbol: "🧗",
    color: "#ff8c00",
    cells: [
      { col: 1, row: 4 }, { col: 1, row: 5 }, { col: 1, row: 6 }, { col: 1, row: 7 },
      { col: 2, row: 4 }, { col: 2, row: 5 }, { col: 2, row: 6 }, { col: 2, row: 7 },
      { col: 3, row: 4 }, { col: 3, row: 5 }, { col: 3, row: 6 }, { col: 3, row: 7 }
    ],
    dialogue: "🧗 [Bouldering & Hangboard]: Technical climbing slab & grip conditioning board. Press E or Action [A] to view stats & climb!",
    inspectPrompt: "CLIMB & STATS"
  },
  {
    id: "kitchen",
    title: "Cyber Bistro Kitchen",
    desc: "Retro fridge, stainless sink, and sizzling stove cooking delicious street treats.",
    symbol: "🍳",
    color: "#ffc107",
    cells: [
      { col: 5, row: 2 }, { col: 6, row: 2 }, { col: 7, row: 2 }, { col: 8, row: 2 }, { col: 9, row: 2 },
      { col: 5, row: 3 }, { col: 6, row: 3 }, { col: 7, row: 3 }, { col: 8, row: 3 }, { col: 9, row: 3 }
    ],
    dialogue: "🍳 [Cyber Bistro Kitchen]: The grill is sizzling hot! Press E or Action [A] to cook food and restore stamina!",
    inspectPrompt: "COOK FOOD"
  },
  {
    id: "bulletin",
    title: "Hall of Fame Portraits",
    desc: "Four framed explorer portraits hanging on the wall celebrating visitors and guestbook reviews.",
    symbol: "🖼️",
    color: "#ffd700",
    cells: [
      { col: 10, row: 1 }, { col: 11, row: 1 }, { col: 12, row: 1 },
      { col: 10, row: 2 }, { col: 11, row: 2 }, { col: 12, row: 2 },
      { col: 10, row: 3 }, { col: 11, row: 3 }, { col: 12, row: 3 }
    ],
    dialogue: "🖼️ [Hall of Fame]: Gilded portrait gallery of overworld explorers. Press E to leave your review in the Guestbook!",
    inspectPrompt: "VIEW GUESTBOOK"
  },
  {
    id: "anime",
    title: "Manga & Anime Lounge",
    desc: "Cozy shelves packed with manga volumes, retro CRT monitor, and plush beanbags.",
    symbol: "📚",
    color: "#8a2be2",
    cells: [
      { col: 13, row: 2 }, { col: 14, row: 2 }, { col: 15, row: 2 }, { col: 16, row: 2 },
      { col: 13, row: 3 }, { col: 14, row: 3 }, { col: 15, row: 3 }, { col: 16, row: 3 },
      { col: 13, row: 4 }, { col: 14, row: 4 }, { col: 15, row: 4 }, { col: 16, row: 4 },
      { col: 14, row: 5 }, { col: 15, row: 5 }
    ],
    dialogue: "📚 [Manga Lounge]: Raghav's all-time favorites, current watchlist, and retro anime lore. Press E or Action [A] to enter!",
    inspectPrompt: "OPEN LOUNGE"
  },
  {
    id: "computerglowing",
    title: "Command Deck PC",
    desc: "Triple-monitor development command deck displaying live code, terminals, and charts.",
    symbol: "💻",
    color: "#00ffff",
    cells: [
      { col: 7, row: 4 }, { col: 8, row: 4 }, { col: 9, row: 4 }, { col: 10, row: 4 }, { col: 11, row: 4 },
      { col: 7, row: 5 }, { col: 8, row: 5 }, { col: 9, row: 5 }, { col: 10, row: 5 }, { col: 11, row: 5 },
      { col: 7, row: 6 }, { col: 8, row: 6 }, { col: 9, row: 6 }, { col: 10, row: 6 }, { col: 11, row: 6 },
      { col: 8, row: 7 }, { col: 9, row: 7 }, { col: 10, row: 7 }
    ],
    dialogue: "💻 [Command Deck]: Triple monitors running Vite, React, and Python crawlers. Press E to inspect developer project files!",
    inspectPrompt: "OPEN PC"
  },
  {
    id: "trekking",
    title: "Trek & Travel Campground",
    desc: "Cozy dome tent, campfire, sleeping bags, and travel scrapbook detailing alpine expeditions.",
    symbol: "⛺",
    color: "#2e7d32",
    cells: [
      { col: 1, row: 8 }, { col: 2, row: 8 }, { col: 3, row: 8 }, { col: 4, row: 8 }, { col: 5, row: 8 },
      { col: 1, row: 9 }, { col: 2, row: 9 }, { col: 3, row: 9 }, { col: 4, row: 9 }, { col: 5, row: 9 },
      { col: 1, row: 10 }, { col: 2, row: 10 }, { col: 3, row: 10 }, { col: 4, row: 10 }, { col: 5, row: 10 },
      { col: 1, row: 11 }, { col: 2, row: 11 }, { col: 3, row: 11 }, { col: 4, row: 11 }, { col: 5, row: 11 },
      { col: 2, row: 12 }, { col: 3, row: 12 }, { col: 4, row: 12 }
    ],
    dialogue: "⛺ [Trek Campground]: Raghav's travel scrapbook detailing Corsica GR20, Kyoto temple trails, and Hampi boulders. Press E to open!",
    inspectPrompt: "READ DIARY"
  },
  {
    id: "bike",
    title: "Red Motorcycle & Bike Garage",
    desc: "Sleek red cafe-racer motorcycle, rolling tool cabinet, and spare tyres.",
    symbol: "🏍️",
    color: "#e53935",
    cells: [
      { col: 8, row: 10 }, { col: 9, row: 10 }, { col: 10, row: 10 }, { col: 11, row: 10 },
      { col: 7, row: 11 }, { col: 8, row: 11 }, { col: 9, row: 11 }, { col: 10, row: 11 }, { col: 11, row: 11 },
      { col: 8, row: 12 }, { col: 9, row: 12 }, { col: 10, row: 12 }, { col: 11, row: 12 }
    ],
    dialogue: "🏍️ [Garage]: Red motorcycle tuned and ready! Press E or Action [A] to mount the vehicle and start the lap time trial!",
    inspectPrompt: "START TIME TRIAL"
  },
  {
    id: "tacticboard",
    title: "Soccer Stadium Pitch",
    desc: "Regulation turf pitch, tactical board, and full goal net celebrating FC Barcelona and Messi.",
    symbol: "⚽",
    color: "#00e676",
    cells: [
      { col: 14, row: 9 }, { col: 15, row: 9 }, { col: 16, row: 9 }, { col: 17, row: 9 },
      { col: 14, row: 10 }, { col: 15, row: 10 }, { col: 16, row: 10 }, { col: 17, row: 10 },
      { col: 14, row: 11 }, { col: 15, row: 11 }, { col: 16, row: 11 }, { col: 17, row: 11 },
      { col: 14, row: 12 }, { col: 15, row: 12 }, { col: 16, row: 12 }, { col: 17, row: 12 }
    ],
    dialogue: "⚽ [Soccer Pitch]: The turf is freshly cut! Press E or Action [A] to start the 1v1 Penalty Shootout Match!",
    inspectPrompt: "PLAY MATCH"
  },
  {
    id: "bed",
    title: "Cozy Spawning Bed",
    desc: "Warm honey-wood bed with gold diamond quilt. Fully restores energy and social battery.",
    symbol: "🛏️",
    color: "#fbc02d",
    cells: [
      { col: 1, row: 4 }, { col: 2, row: 4 },
      { col: 3, row: 1 }, { col: 3, row: 2 }, { col: 3, row: 3 }, { col: 3, row: 4 }
    ],
    dialogue: "🛏️ [Spawning Bed]: Cozy quilt bed. Restores 100% Social Battery and resets your spawn point.",
    inspectPrompt: "REST"
  }
];

// The bedroom's own collision grid, whatever map is active. Raghav's NPC
// pathing uses this: he never leaves the bedroom.
export function isRoomTileSolid(col, row) {
  if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return true;
  return SOLID_TILES.has(`${col},${row}`);
}

// Collision for the map the player is on now (see MAPS / setActiveMap below)
export function isTileSolid(col, row) {
  if (activeMapId === 'room') return isRoomTileSolid(col, row);
  const map = MAPS[activeMapId];
  if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return true;
  return map.solid.has(`${col},${row}`);
}

// Furniture dialogue helper for collision hits
export function getFurnitureDialogue(col, row) {
  if (activeMapId !== 'room') {
    const prop = MAPS[activeMapId].props.find(p =>
      p.bump && col >= p.col && col < p.col + p.w && row >= p.row && row < p.row + p.h);
    return prop ? prop.bump : null;
  }
  if (col >= 1 && col <= 2 && row >= 1 && row <= 3) {
    return "🛏️ [Spawning Bed]: Cozy gold diamond quilt bed. Restores 100% Social Battery.";
  }
  // Climbing wall is the solid column 1 (column 0 is the outer border); checked
  // before the campground so bumping the wall at rows 8-13 names the wall
  if ((col === 0 || col === 1) && row >= 1 && row <= 13) {
    return "🧗 [Bouldering Wall]: 10-foot climbing slab covered in colorful grip holds. Finger strength required!";
  }
  if (col >= 6 && col <= 8 && row === 1) {
    return "🍳 [Bistro Kitchen]: Multi-burner cooking stove, sink, and retro fridge. Press E to cook street eats!";
  }
  if (col >= 13 && col <= 17 && row >= 1 && row <= 4) {
    return "📚 [Manga Lounge]: Cozy anime books, retro CRT, and soft beanbags. Press E to test your trivia lore!";
  }
  if (col >= 9 && col <= 11 && row === 5) { // the solid desk tiles (8,5 is walkable)
    return "💻 [Command Deck]: Triple-monitor terminal running code. Talk to Raghav or press E to inspect projects!";
  }
  if (col >= 1 && col <= 5 && row >= 8 && row <= 13) {
    return "⛺ [Trek Campground]: Alpine tent, campfire, and travel scrapbook detailing mountain expeditions.";
  }
  if (col >= 8 && col <= 12 && row >= 10 && row <= 12) {
    return "🏍️ [Garage]: Red motorcycle and rolling tool chest. Press E to start the lap trial or inspect tech stack!";
  }
  if (col >= 14 && col <= 18 && row >= 8 && row <= 13) {
    return "⚽ [Soccer Pitch]: Fresh grass turf and goal net. Press E to play a 1v1 penalty match!";
  }
  return null;
}

// Floor zone getter
export function getFloorType(col, row) {
  if (col >= 1 && col <= 5 && row >= 8 && row <= 13) {
    return "forest-floor"; // Camping
  }
  if (col >= 8 && col <= 12 && row >= 10 && row <= 13) {
    return "garage-floor"; // Concrete garage
  }
  if (col >= 14 && col <= 18 && row >= 8 && row <= 13) {
    return "soccer-turf";  // Green soccer turf
  }
  if (col >= 13 && col <= 18 && row >= 1 && row <= 4) {
    return "manga-lounge"; // Tatami / rug lounge
  }
  if (col >= 7 && col <= 11 && row >= 5 && row <= 7) {
    return "rug";          // Persian rug under desk
  }
  return "wood";           // Base wood plank floor
}

export function getTileType(col, row) {
  // 1. Boundary Walls
  if (row === 0) return "wall-top";
  if (row === MAP_ROWS - 1) return "wall-bottom";
  if (col === 0 || col === MAP_COLS - 1) return "wall-side";

  // 2. Fixed Major Furniture Props
  if ((col === 1 || col === 2) && (row === 1 || row === 2)) return "bed";
  if (col === 1 && row >= 3 && row <= 9) return "bouldering-wall";
  if (col === 17 && row === 1) return "bookshelf";
  if (col === 11 && row === 1) return "bulletin";
  if (col === 6 && row === 1) return "stove";
  if (col === 7 && row === 1) return "kitchen-counter";
  if (col === 8 && row === 1) return "fridge";
  if (col === 18 && (row === 10 || row === 11 || row === 12)) return "goalpost";

  // 3. Zone Floors
  if (isTileSolid(col, row)) return "solid";
  return getFloorType(col, row);
}

// ── Multi-map overworld ────────────────────────────────────────────────────
// Every map shares the bedroom's 20x15 grid so the renderer's percentages stay
// the same. The bedroom keeps its hand-tuned data above; the other maps are
// built from the plain descriptions below.
//
// ground:  [{ tile, col, row, w, h }]  drawn in order, later rects on top
// props:   [{ img, col, row, w, h, solid, bump }]  image sits on the rect's
//          bottom edge; solid blocks every cell of the rect; bump = text shown
//          when the player walks into it
// spots:   [{ id, col, row, title, symbol, inspectPrompt, dialogue, action?, lore? }]
//          the player stands on (col,row) to use it. action = an existing
//          activity id ('tacticboard', 'bouldering', 'computerglowing') or
//          'project:<id>'; lore = lines shown one per press of A/E
// warps:   [{ col, row, dir, to, toCol, toRow, toDir, label }]  standing on
//          (col,row) and walking `dir` (or pressing A/E) moves to map `to`

const TILE_URL = {
  grass: '/maps/tiles/grass.png',
  path: '/maps/tiles/path.png',
  turf: '/grassturf.webp',
  sideline: '/maps/tiles/pitch-sideline.png',
  gym: '/maps/tiles/gym-floor.png',
  lab: '/maps/tiles/lab-floor.png',
};
export const tileUrl = (name) => TILE_URL[name];
export const propUrl = (name) => `/maps/props/${name}.png`;

const OUTDOOR_BORDER = (() => {
  const trees = [];
  for (let c = 0; c < MAP_COLS; c++) {
    trees.push({ img: 'tree', col: c, row: 0, w: 1, h: 1, solid: true });
    trees.push({ img: 'tree', col: c, row: MAP_ROWS - 1, w: 1, h: 1, solid: true });
  }
  for (let r = 1; r < MAP_ROWS - 1; r++) {
    trees.push({ img: 'tree', col: 0, row: r, w: 1, h: 1, solid: true });
    trees.push({ img: 'tree', col: MAP_COLS - 1, row: r, w: 1, h: 1, solid: true });
  }
  return trees;
})();

const MAP_DEFS = {
  room: {
    name: "RAGHAV'S ROOM", icon: '🏠', indoor: true,
    ground: [], props: [], spots: [],
    warps: [
      { col: 7, row: 13, dir: 'down', to: 'town', toCol: 3, toRow: 4, toDir: 'down', label: 'GO OUTSIDE' },
    ],
  },

  town: {
    name: 'PIXEL TOWN', icon: '🌳', indoor: false,
    ground: [
      { tile: 'grass', col: 0, row: 0, w: 20, h: 15 },
      { tile: 'path', col: 1, row: 4, w: 18, h: 2 },
      { tile: 'path', col: 12, row: 6, w: 2, h: 7 },
      { tile: 'path', col: 14, row: 11, w: 4, h: 2 },
    ],
    props: [
      ...OUTDOOR_BORDER,
      { img: 'house-front', col: 2, row: 1, w: 3, h: 3, solid: true, bump: "🏠 Raghav's house. The door is right in the middle." },
      { img: 'gym-front', col: 8, row: 1, w: 3, h: 3, solid: true, bump: '🧗 The climbing gym. You can smell the chalk from here.' },
      { img: 'lab-front', col: 14, row: 1, w: 3, h: 3, solid: true, bump: '🧪 The projects lab. Something is compiling inside.' },
      { img: 'pitch-gate', col: 15, row: 9, w: 3, h: 3, solid: true, bump: '⚽ The football pitch gate. Blaugrana stripes, of course.' },
      { img: 'lamp', col: 6, row: 2, w: 1, h: 2, solid: true },
      { img: 'lamp', col: 12, row: 2, w: 1, h: 2, solid: true },
      { img: 'signpost', col: 11, row: 6, w: 1, h: 1, solid: true, bump: '🪧 A signpost. Stand next to it and press A to read.' },
      { img: 'pond', col: 3, row: 8, w: 3, h: 3, solid: true, bump: '💧 A calm pond. Something round and white sits at the bottom. A lost football?' },
      { img: 'bush', col: 9, row: 8, w: 1, h: 1, solid: true },
      { img: 'bush', col: 10, row: 8, w: 1, h: 1, solid: true },
      { img: 'bush', col: 1, row: 12, w: 1, h: 1, solid: true },
      { img: 'flowers', col: 2, row: 7, w: 1, h: 1 },
      { img: 'flowers', col: 7, row: 9, w: 1, h: 1 },
      { img: 'flowers', col: 5, row: 12, w: 1, h: 1 },
      { img: 'flowers', col: 17, row: 7, w: 1, h: 1 },
      ...[2, 3, 4, 5, 6, 7].map(c => ({ img: 'fence', col: c, row: 13, w: 1, h: 1, solid: true })),
    ],
    spots: [
      {
        id: 'town-sign', col: 12, row: 6, title: 'Town Signpost', symbol: '🪧', inspectPrompt: 'READ SIGN',
        dialogue: '🪧 [Signpost]: Press A to read.',
        lore: [
          "🪧 ← HOME (Raghav's room)   ↑ CLIMBING GYM   ↗ PROJECTS LAB   ↘ FOOTBALL PITCH",
          '🪧 Welcome to Pixel Town. Population: Raghav, one cat, and you.',
        ],
      },
    ],
    warps: [
      { col: 3, row: 4, dir: 'up', to: 'room', toCol: 7, toRow: 13, toDir: 'up', label: 'ENTER HOUSE' },
      { col: 9, row: 4, dir: 'up', to: 'gym', toCol: 9, toRow: 13, toDir: 'up', label: 'ENTER GYM' },
      { col: 15, row: 4, dir: 'up', to: 'lab', toCol: 9, toRow: 13, toDir: 'up', label: 'ENTER LAB' },
      { col: 16, row: 12, dir: 'up', to: 'pitch', toCol: 9, toRow: 13, toDir: 'up', label: 'ENTER PITCH' },
    ],
  },

  pitch: {
    name: 'FOOTBALL PITCH', icon: '⚽', indoor: false, pitchLines: { col: 2, row: 3, w: 16, h: 9 },
    ground: [
      { tile: 'sideline', col: 0, row: 0, w: 20, h: 15 },
      { tile: 'turf', col: 2, row: 3, w: 16, h: 9 },
    ],
    props: [
      { img: 'jersey-frame', col: 2, row: 1, w: 1, h: 2, solid: true, bump: '🔟 A framed #10 shirt in red and dark blue.' },
      { img: 'trophy-case', col: 4, row: 1, w: 2, h: 2, solid: true, bump: '🏆 A glass case full of shiny cups.' },
      { img: 'goal', col: 8, row: 1, w: 4, h: 2, solid: true, bump: '🥅 The goal. The net is still swinging.' },
      { img: 'ball-rack', col: 13, row: 1, w: 1, h: 2, solid: true, bump: '⚽ A rack of match balls.' },
      { img: 'scoreboard', col: 15, row: 1, w: 3, h: 2, solid: true, bump: '📟 The scoreboard.' },
      { img: 'bench', col: 2, row: 13, w: 3, h: 1, solid: true, bump: '🪑 The home dugout.' },
      { img: 'bench', col: 14, row: 13, w: 3, h: 1, solid: true, bump: '🪑 The away dugout.' },
      // invisible edge: the pitch is open-air but the map still needs a boundary
      ...Array.from({ length: 20 }, (_, c) => ({ col: c, row: 0, w: 1, h: 1, solid: true })),
      ...Array.from({ length: 20 }, (_, c) => ({ col: c, row: 14, w: 1, h: 1, solid: true })),
      ...Array.from({ length: 13 }, (_, r) => ({ col: 0, row: r + 1, w: 1, h: 1, solid: true })),
      ...Array.from({ length: 13 }, (_, r) => ({ col: 19, row: r + 1, w: 1, h: 1, solid: true })),
    ],
    spots: [
      {
        id: 'pitch-jersey', col: 2, row: 3, title: 'The #10 Shirt', symbol: '🔟', inspectPrompt: 'READ',
        dialogue: "🔟 [#10 Shirt]: Raghav's favourite player wore this number. Press A to read.",
        lore: [
          '🔟 Leo Messi: first-team debut for Barcelona in 2004, left in 2021.',
          '🔟 672 goals for the club, more than anyone in its history.',
          "🔟 Eight Ballon d'Or awards. Raghav has watched every highlight reel at least twice.",
        ],
      },
      {
        id: 'pitch-trophies', col: 4, row: 3, title: 'Trophy Cabinet', symbol: '🏆', inspectPrompt: 'READ',
        dialogue: '🏆 [Trophy Cabinet]: Press A to look closer.',
        lore: [
          '🏆 2009: Barça win six trophies in one calendar year. Nobody had done that before.',
          '🏆 2015: another treble, with Messi, Suárez and Neymar up front.',
          "🏆 The shelf at the bottom is for Raghav's own trophies. It is still being dusted.",
        ],
      },
      {
        id: 'pitch-scoreboard', col: 16, row: 3, title: 'Scoreboard', symbol: '📟', inspectPrompt: 'READ',
        dialogue: '📟 [Scoreboard]: Stuck on one famous score. Press A.',
        lore: [
          '📟 BARÇA 6 – 1 PSG. 8 March 2017, the night of La Remontada.',
          '📟 4–0 down from the first leg. Sergi Roberto scored the sixth in the 95th minute.',
        ],
      },
      {
        id: 'tacticboard', col: 13, row: 3, title: '1v1 Challenge', symbol: '⚽', inspectPrompt: 'CHALLENGE 1V1',
        dialogue: '⚽ [Match Balls]: Fancy a 1v1 against Raghav? Press A to pick a difficulty and kick off!',
        action: 'tacticboard',
      },
      {
        id: 'pitch-bench', col: 3, row: 12, title: 'Home Dugout', symbol: '🪑', inspectPrompt: 'READ',
        dialogue: '🪑 [Dugout]: Press A to read the names scratched into the bench.',
        lore: [
          '🪑 "RAGHAV was here". He never stays on the bench for long.',
          '🪑 Five-a-side rule #1: whoever brings the ball picks the teams.',
        ],
      },
    ],
    warps: [
      { col: 9, row: 13, dir: 'down', to: 'town', toCol: 16, toRow: 12, toDir: 'down', label: 'BACK TO TOWN' },
    ],
  },

  gym: {
    name: 'BOULDER GYM', icon: '🧗', indoor: true,
    ground: [{ tile: 'gym', col: 0, row: 0, w: 20, h: 15 }],
    props: [
      ...[2, 4, 6, 8, 10, 12, 14, 16].map(c => ({
        img: 'climb-panel', col: c, row: 1, w: 2, h: 2, solid: true,
        bump: '🧗 A wall of coloured holds. Stand on the mat and press A to climb.',
      })),
      ...[2, 4, 6, 8, 10, 12, 14, 16].map(c => ({ img: 'crash-mat', col: c, row: 3, w: 2, h: 1 })),
      { img: 'rope', col: 18, row: 1, w: 1, h: 2, solid: true, bump: '🪢 A top rope. Not today.' },
      { img: 'chalk-bucket', col: 3, row: 7, w: 1, h: 1, solid: true, bump: '🤍 A bucket of chalk.' },
      { img: 'gym-sign', col: 13, row: 11, w: 4, h: 1, solid: true, bump: '🪧 The grade board.' },
    ],
    spots: [
      {
        id: 'bouldering', col: 9, row: 3, title: 'Main Boulder Wall', symbol: '🧗', inspectPrompt: 'CLIMB',
        dialogue: '🧗 [Main Wall]: Fresh route set today. Press A to start climbing!',
        action: 'bouldering',
      },
      {
        id: 'gym-hampi', col: 4, row: 3, title: 'Hampi Replica', symbol: '🪨', inspectPrompt: 'READ',
        dialogue: '🪨 [Replica Panel]: A copy of a granite problem from Hampi. Press A.',
        lore: [
          "🪨 Hampi: a boulder field full of granite, and Raghav's favourite place to climb.",
          '🪨 This panel copies a V5 he topped there. The real rock hurts more.',
        ],
      },
      {
        id: 'gym-chalk', col: 3, row: 8, title: 'Chalk Bucket', symbol: '🤍', inspectPrompt: 'CHALK UP',
        dialogue: '🤍 [Chalk]: Dry hands, better grip. Press A.',
        lore: [
          '🤍 You chalk up. Your hands look very serious now.',
          '🤍 Rule of the gym: brush the holds when you are done.',
        ],
      },
      {
        id: 'gym-grades', col: 14, row: 10, title: 'Grade Board', symbol: '🪧', inspectPrompt: 'READ',
        dialogue: '🪧 [Grade Board]: The V-scale explained. Press A.',
        lore: [
          '🪧 V0 is where everyone starts. Each number up is a real step harder.',
          "🪧 Raghav's rule: one new problem every session, even an easy one.",
        ],
      },
    ],
    warps: [
      { col: 9, row: 13, dir: 'down', to: 'town', toCol: 9, toRow: 4, toDir: 'down', label: 'BACK TO TOWN' },
    ],
  },

  lab: {
    name: 'PROJECTS LAB', icon: '🧪', indoor: true,
    ground: [{ tile: 'lab', col: 0, row: 0, w: 20, h: 15 }],
    props: [
      { img: 'server-rack', col: 2, row: 1, w: 1, h: 2, solid: true, bump: '🗄️ Server racks humming away.' },
      { img: 'server-rack', col: 3, row: 1, w: 1, h: 2, solid: true, bump: '🗄️ Server racks humming away.' },
      { img: 'workbench', col: 5, row: 1, w: 2, h: 2, solid: true, bump: '🔧 A workbench covered in cables.' },
      { img: 'terminal', col: 8, row: 1, w: 2, h: 2, solid: true, bump: '💻 The main terminal.' },
      { img: 'whiteboard', col: 11, row: 1, w: 3, h: 2, solid: true, bump: '📋 A whiteboard full of arrows.' },
      { img: 'server-rack', col: 16, row: 1, w: 1, h: 2, solid: true, bump: '🗄️ Server racks humming away.' },
      { img: 'server-rack', col: 17, row: 1, w: 1, h: 2, solid: true, bump: '🗄️ Server racks humming away.' },
      { img: 'project-pedestal', col: 4, row: 6, w: 1, h: 2, solid: true, bump: '🔮 A glowing project display.' },
      { img: 'project-pedestal', col: 9, row: 6, w: 1, h: 2, solid: true, bump: '🏡 A glowing project display.' },
      { img: 'project-pedestal', col: 14, row: 6, w: 1, h: 2, solid: true, bump: '⚽ A glowing project display.' },
    ],
    spots: [
      {
        id: 'computerglowing', col: 8, row: 3, title: 'Main Terminal', symbol: '💻', inspectPrompt: 'OPEN PC',
        dialogue: '💻 [Main Terminal]: Every project in one place. Press A to open.',
        action: 'computerglowing',
      },
      {
        id: 'lab-whiteboard', col: 12, row: 3, title: 'Idea Whiteboard', symbol: '📋', inspectPrompt: 'READ',
        dialogue: '📋 [Whiteboard]: Press A to read the scribbles.',
        lore: [
          '📋 "Ship small, ship often." Underlined three times.',
          '📋 A half-erased plan for more maps. You are standing in one of them.',
        ],
      },
      {
        id: 'project:scraper', col: 4, row: 8, title: 'Jujutsu Stock Scraper', symbol: '🔮', inspectPrompt: 'VIEW PROJECT',
        dialogue: '🔮 [Project]: Jujutsu Stock Scraper. Press A to open it.', action: 'project:scraper',
      },
      {
        id: 'project:rpg', col: 9, row: 8, title: 'Cozy RPG Room Engine', symbol: '🏡', inspectPrompt: 'VIEW PROJECT',
        dialogue: '🏡 [Project]: The engine running this world. Press A to open it.', action: 'project:rpg',
      },
      {
        id: 'project:tactics', col: 14, row: 8, title: 'UEFA Tactics Backtracker', symbol: '⚽', inspectPrompt: 'VIEW PROJECT',
        dialogue: '⚽ [Project]: UEFA Tactics Backtracker. Press A to open it.', action: 'project:tactics',
      },
    ],
    warps: [
      { col: 9, row: 13, dir: 'down', to: 'town', toCol: 15, toRow: 4, toDir: 'down', label: 'BACK TO TOWN' },
    ],
  },
};

// Indoor maps get a solid wall ring; outdoor maps are closed off by solid
// border props (trees on the town, invisible edges on the pitch). Prop rects
// marked solid block every cell they cover.
function buildSolid(def) {
  const solid = new Set();
  if (def.indoor) {
    for (let c = 0; c < MAP_COLS; c++) { solid.add(`${c},0`); solid.add(`${c},${MAP_ROWS - 1}`); }
    for (let r = 0; r < MAP_ROWS; r++) { solid.add(`0,${r}`); solid.add(`${MAP_COLS - 1},${r}`); }
  }
  def.props.forEach(p => {
    if (!p.solid) return;
    for (let c = p.col; c < p.col + p.w; c++) {
      for (let r = p.row; r < p.row + p.h; r++) solid.add(`${c},${r}`);
    }
  });
  return solid;
}

export const MAPS = Object.fromEntries(
  Object.entries(MAP_DEFS).map(([id, def]) => [id, { id, ...def, solid: buildSolid(def) }])
);

let activeMapId = 'room';
export const setActiveMap = (id) => { activeMapId = id; };
export const getActiveMapId = () => activeMapId;

// The warp whose standing tile is (col,row) on the active map, if any
export function getWarpAt(col, row) {
  return MAPS[activeMapId].warps.find(w => w.col === col && w.row === row) || null;
}
