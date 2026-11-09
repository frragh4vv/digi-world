// Map configuration for the 2D RPG world: Raghav's room and the town outside.
//
// Each map is one painted background image (public/room.webp, public/town.webp)
// with a 20x15 grid laid over it. `grid` marks which cells are walls/furniture
// ('#') and which are walkable floor ('.'). Everything is placed by cell:
// (col, row), col 0-19 left to right, row 0-14 top to bottom.
//
// spots:  the player stands on (col,row) and presses A/E.
//         action = an existing activity id ('kitchen', 'bouldering', 'bike', ...)
//         lore   = lines shown one per press
// warps:  standing on (col,row) and walking `dir` (or pressing A/E) moves to
//         map `to`, arriving at (toCol,toRow) facing toDir
// bumps:  text shown when the player walks into a wall cell inside the rect
// zones:  named areas that flash a banner the first time you walk into them

export const MAP_COLS = 20;
export const MAP_ROWS = 15;

const MAP_DEFS = {
  room: {
    name: "RAGHAV'S ROOM", icon: '🏠',
    background: '/room.webp',
    grid: [
      '####################', // 0  top wall
      '####################', // 1
      '####################', // 2
      '####################', // 3  door (7-8), music table, kitchen, bookshelf
      '#######..#######..##', // 4  doormat at 7-8; rug in front of the beanbags
      '####..............##', // 5  guitar at 3; gap between the beanbags at 15
      '####.....###...#..##', // 6  desk 9-11, lower beanbag at 15
      '##.......###....####', // 7  gaming nook wall from 16
      '#####....###....####', // 8  ring light 2, camera table 3-4, desk + chair 9-11
      '#####.#.........####', // 9  ring light, camera table, partition at 6
      '###...#.####....####', // 10 bed 8-11, gaming chair
      '###..##.####....####', // 11 tripod foot at 5
      '##.#..#.######.#####', // 12 stool 3, poster 12-13
      '##..###.######.#####', // 13 basket 1, small table 4-5
      '####################', // 14 bottom wall
    ],
    bumps: [
      { col: 2, row: 3, w: 5, h: 3, text: '🎵 [Music Corner]: Turntable, speakers and a guitar. Stand in front and press A.' },
      { col: 8, row: 3, w: 6, h: 2, text: '🍳 [Kitchen]: Something always smells good here. Press A in front of it to cook.' },
      { col: 12, row: 1, w: 3, h: 4, text: '📚 [Bookshelf]: Manga, Hunter x Hunter volumes, and a pink plush keeping watch.' },
      { col: 8, row: 5, w: 3, h: 4, text: '💻 [Desk]: Three monitors, all running something. Stand to the right and press A.' },
      { col: 8, row: 10, w: 4, h: 4, text: '🛏️ [Bed]: Very tempting. Press A from the side to rest.' },
      { col: 12, row: 12, w: 2, h: 2, text: '⚽ [Poster]: A footballer mid-kick in red and dark blue.' },
      { col: 16, row: 7, w: 4, h: 7, text: '🎮 [Gaming Nook]: TV, console and a very worn-in gaming chair.' },
      { col: 2, row: 8, w: 4, h: 6, text: '🎬 [Creator Corner]: Ring light, cameras and a basket of yarn.' },
    ],
    zones: [
      { id: 'music', name: 'MUSIC CORNER', icon: '🎵', col: 2, row: 4, w: 5, h: 2 },
      { id: 'kitchen', name: 'KITCHEN', icon: '🍳', col: 9, row: 4, w: 4, h: 2 },
      { id: 'lounge', name: 'ANIME LOUNGE', icon: '📚', col: 13, row: 4, w: 5, h: 3 },
      { id: 'deck', name: 'COMMAND DECK', icon: '💻', col: 7, row: 6, w: 6, h: 3 },
      { id: 'craft', name: 'CREATOR & CRAFT CORNER', icon: '🧶', col: 1, row: 9, w: 5, h: 5 },
      { id: 'gaming', name: 'GAMING NOOK', icon: '🎮', col: 13, row: 8, w: 3, h: 6 },
    ],
    spots: [
      {
        id: 'music', col: 4, row: 5, title: 'Music Corner', symbol: '🎵', inspectPrompt: 'LISTEN',
        dialogue: '🎵 [Music Corner]: Press A to see what is on repeat.',
        lore: [
          "🎵 The turntable is Raghav's favourite thing in the room. The guitar is a work in progress.",
          '🎵 Fairy lights on, headphones on, world off.',
        ],
      },
      { id: 'kitchen', col: 10, row: 5, title: 'Kitchen', symbol: '🍳', inspectPrompt: 'COOK FOOD', action: 'kitchen',
        dialogue: '🍳 [Kitchen]: The stove is warm. Press A to cook something and restore stamina!' },
      { id: 'fridge-raid', col: 11, row: 5, title: 'Suspicious Fridge', symbol: '🧊', inspectPrompt: 'RAID FRIDGE', action: 'fridge-raid',
        dialogue: "🧊 [Fridge]: Raghav labelled everything 'DO NOT EAT'. Press A anyway." },
      { id: 'anime', col: 13, row: 5, title: 'Bookshelf & Manga', symbol: '📚', inspectPrompt: 'MANGA TRIVIA', action: 'anime',
        dialogue: '📚 [Bookshelf]: Hunter x Hunter volumes and one pink plush. Press A to test your anime lore!' },
      { id: 'bulletin', col: 17, row: 5, title: 'Guest Couch', symbol: '🛋️', inspectPrompt: 'GUESTBOOK',
        action: 'bulletin', dialogue: '🛋️ [Guest Couch]: Every visitor gets the couch. Press A to see the Explorer Log & sign the guestbook!' },
      { id: 'computerglowing', col: 12, row: 7, title: 'Command Deck PC', symbol: '💻', inspectPrompt: 'OPEN PC', action: 'computerglowing',
        dialogue: '💻 [Command Deck]: Triple monitors running code. Press A to open the project files!' },
      {
        id: 'room-crochet', col: 3, row: 11, title: 'Yarn Basket', symbol: '🧶', inspectPrompt: 'READ',
        dialogue: '🧶 [Yarn Basket]: Wishlist quest in progress. Press A.',
        lore: [
          '🧶 WISHLIST QUEST: learn to crochet. Current progress: one very wobbly scarf.',
          "🧶 The scarf on the stool is attempt number one. It's… a scarf. Mostly.",
        ],
      },
      {
        id: 'room-reels', col: 4, row: 10, title: 'Creator Corner', symbol: '🎬', inspectPrompt: 'READ',
        dialogue: '🎬 [Ring Light]: The reels studio. Press A.',
        lore: [
          '🎬 SIDE QUEST: make reels. The ring light is set up. The courage is loading…',
          '🎬 Cooking, football, trips: the reels will be about whatever Raghav is up to.',
        ],
      },
      { id: 'bed', col: 7, row: 11, title: 'Bed', symbol: '🛏️', inspectPrompt: 'REST', action: 'bed',
        dialogue: '🛏️ [Bed]: Cozy and slightly unmade. Press A to rest and restore 100% energy.' },
      {
        id: 'room-poster', col: 14, row: 12, title: 'Football Poster', symbol: '⚽', inspectPrompt: 'READ',
        dialogue: '⚽ [Poster]: A footballer mid-kick in blaugrana. Press A.',
        lore: [
          '⚽ Barça since forever. Messi is the reason.',
          '⚽ The real pitch is outside: out the door, across the path, top right.',
        ],
      },
      {
        id: 'room-gaming', col: 14, row: 9, title: 'Gaming Nook', symbol: '🎮', inspectPrompt: 'READ',
        dialogue: '🎮 [Gaming Nook]: TV, console and a phone on charge. Press A.',
        lore: [
          '🎮 On the phone: BGMI and Clash Royale. On the PC: FIFA, always FIFA.',
          '🎮 House rule: one more match means at least three more matches.',
        ],
      },
    ],
    warps: [
      { col: 7, row: 4, dir: 'up', to: 'town', toCol: 3, toRow: 6, toDir: 'down', label: 'GO OUTSIDE' },
      { col: 8, row: 4, dir: 'up', to: 'town', toCol: 3, toRow: 6, toDir: 'down', label: 'GO OUTSIDE' },
    ],
  },

  town: {
    name: 'THE NEIGHBOURHOOD', icon: '🌳',
    background: '/town.webp',
    grid: [
      '####################', // 0  trees, roofs
      '####################', // 1  house, terrace, pitch
      '####################', // 2
      '####################', // 3
      '#######.############', // 4  house 1-5, motorcycle 6, terrace 8-11, pitch 12-19
      '#######.############', // 5
      '#............#######', // 6  path; fence + bench on the right
      '#........##.........', // 7  path; chai stall 9-10
      '##...###.##........#', // 8  bush, quest board 5-6, mailbox 7
      '#.##.....##.....####', // 9  boulder 2-3, stools 9-10, tent 16-18
      '#.##..##.##...######', // 10 bench 6-7, log 14-15
      '#.##..##......##..##', // 11 parallel bars 6-7, log 14, campfire 15, bush 18
      '#.....##.##........#', // 12 crash pad 1-5, bushes 9-10
      '###########..#######', // 13 fence, path gap 11-12
      '####################', // 14 hedge
    ],
    bumps: [
      { col: 1, row: 0, w: 5, h: 6, text: "🏠 Raghav's house. The front door is in the middle." },
      { col: 6, row: 4, w: 1, h: 2, text: '🏍️ His red motorcycle. Stand next to it and press A to ride.' },
      { col: 8, row: 0, w: 4, h: 6, text: '🌙 The rooftop terrace. The stairs are on the right.' },
      { col: 12, row: 0, w: 8, h: 7, text: '⚽ The neighbourhood pitch, fenced off. The 1v1 challenge is in front of the fence.' },
      { col: 5, row: 8, w: 2, h: 1, text: '📌 The quest board. Stand below it and press A.' },
      { col: 7, row: 8, w: 1, h: 1, text: '📮 A red post box.' },
      { col: 9, row: 7, w: 2, h: 4, text: '☕ The chai stall. The best gossip in town happens here.' },
      { col: 2, row: 9, w: 2, h: 3, text: '🧗 The boulder. Stand to its right and press A to climb.' },
      { col: 16, row: 9, w: 3, h: 2, text: '⛺ A tent, pitched for the next trek.' },
    ],
    zones: [
      { id: 'park', name: 'CALISTHENICS PARK', icon: '🏋️', col: 1, row: 9, w: 7, h: 4 },
      { id: 'chai', name: 'CHAI STALL', icon: '☕', col: 8, row: 8, w: 4, h: 3 },
      { id: 'camp', name: 'CAMP CORNER', icon: '⛺', col: 13, row: 9, w: 6, h: 4 },
      { id: 'pitchside', name: 'PITCHSIDE', icon: '⚽', col: 13, row: 7, w: 6, h: 2 },
    ],
    spots: [
      { id: 'bike', col: 7, row: 5, title: 'Red Motorcycle', symbol: '🏍️', inspectPrompt: 'RIDE', action: 'bike',
        dialogue: '🏍️ [Motorcycle]: Tuned and ready. Press A to start the lap time trial!' },
      {
        id: 'town-rooftop', col: 12, row: 6, title: 'Rooftop Bench', symbol: '🌙', inspectPrompt: 'READ',
        dialogue: '🌙 [Rooftop]: A two-seater bench under string lights. Press A.',
        lore: [
          '🌙 The best view in the neighbourhood. Great for sunsets, better for stars.',
          '🌙 Two seats. Only one ever gets used.',
          '🌙 Someday the other seat gets a story too.',
        ],
      },
      {
        id: 'town-quest', col: 6, row: 9, title: 'Quest Board', symbol: '📌', inspectPrompt: 'READ',
        dialogue: '📌 [Quest Board]: One notice is pinned right in the middle. Press A.',
        lore: [
          '📌 PLAYER 2 WANTED. Must enjoy street food, late talks and losing at FIFA.',
          '📌 First-date quests: a beginner climbing session, a chai crawl, a match night.',
          '📌 Green flags: curiosity, good music taste, laughing at your own jokes.',
          '📌 To apply: the red post box is right next to this board.',
        ],
      },
      {
        id: 'town-mailbox', col: 8, row: 8, title: 'Post Box', symbol: '📮', inspectPrompt: 'SEND',
        dialogue: '📮 [Post Box]: Want to say hi? Press A.',
        lore: [
          '📮 Letters go straight to Raghav. (Contact link coming soon.)',
        ],
      },
      {
        id: 'town-chai', col: 11, row: 9, title: 'Chai Stall', symbol: '☕', inspectPrompt: 'READ',
        dialogue: '☕ [Chai Stall]: Plastic stools, cutting chai, the boys. Press A.',
        lore: [
          '☕ MAIN QUEST: roaming with the boys. Every plan starts here and goes nowhere near the plan.',
          '☕ Order: one cutting chai, one samosa, three hours of talking.',
        ],
      },
      { id: 'bouldering', col: 4, row: 10, title: 'Climbing Boulder', symbol: '🧗', inspectPrompt: 'CLIMB', action: 'bouldering',
        dialogue: '🧗 [Boulder]: SIDE QUEST: tried climbing once, loved it. Press A to climb!' },
      {
        id: 'town-workout', col: 5, row: 11, title: 'Calisthenics Bars', symbol: '🏋️', inspectPrompt: 'READ',
        dialogue: '🏋️ [Bars]: Pull-up bars and dips. Press A.',
        lore: [
          '🏋️ Workouts happen randomly and intensely, usually after watching one motivational video.',
          '🏋️ Current goal: clean muscle-ups. Current reality: very clean pull-ups.',
        ],
      },
      { id: 'tacticboard', col: 16, row: 7, title: '1v1 Challenge', symbol: '⚽', inspectPrompt: 'CHALLENGE 1V1', action: 'tacticboard',
        dialogue: '⚽ [Pitch]: Fancy a 1v1 against Raghav? Press A to pick a difficulty and kick off!' },
      {
        id: 'town-dugout', col: 14, row: 7, title: 'Pitchside Bench', symbol: '🔟', inspectPrompt: 'READ',
        dialogue: '🔟 [Bench]: Someone carved a 10 into it. Press A.',
        lore: [
          "🔟 Leo Messi: Barcelona from 2004 to 2021, the club's all-time top scorer with 672 goals.",
          '🔟 8 March 2017: Barça 6–1 PSG. Down 4–0 from the first leg, Sergi Roberto scored the sixth in the 95th minute.',
          '🔟 Every weekend game here ends with someone claiming they did a Messi.',
        ],
      },
      { id: 'trekking', col: 17, row: 11, title: 'Camp Corner', symbol: '⛺', inspectPrompt: 'READ DIARY', action: 'trekking',
        dialogue: '⛺ [Camp]: Tent, campfire and the travel scrapbook. Press A to open it!' },
    ],
    warps: [
      { col: 3, row: 6, dir: 'up', to: 'room', toCol: 7, toRow: 5, toDir: 'down', label: 'GO HOME' },
    ],
  },
};

function buildSolid(def) {
  const solid = new Set();
  def.grid.forEach((line, row) => {
    if (line.length !== MAP_COLS) throw new Error(`map grid row ${row} has ${line.length} cells, want ${MAP_COLS}`);
    [...line].forEach((ch, col) => { if (ch === '#') solid.add(`${col},${row}`); });
  });
  if (def.grid.length !== MAP_ROWS) throw new Error(`map grid has ${def.grid.length} rows, want ${MAP_ROWS}`);
  return solid;
}

export const MAPS = Object.fromEntries(
  Object.entries(MAP_DEFS).map(([id, def]) => [id, { id, ground: [], props: [], ...def, solid: buildSolid(def) }])
);

let activeMapId = 'room';
export const setActiveMap = (id) => { activeMapId = id; };
export const getActiveMapId = () => activeMapId;

const solidOn = (mapId, col, row) =>
  col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS || MAPS[mapId].solid.has(`${col},${row}`);

// The room's grid, whatever map is active (Raghav's NPC never leaves the room)
export const isRoomTileSolid = (col, row) => solidOn('room', col, row);

// Collision on the map the player is on now
export const isTileSolid = (col, row) => solidOn(activeMapId, col, row);

// Text for walking into furniture on the active map
export function getFurnitureDialogue(col, row) {
  const b = MAPS[activeMapId].bumps.find(z =>
    col >= z.col && col < z.col + z.w && row >= z.row && row < z.row + z.h);
  return b ? b.text : null;
}

// The banner zone containing (col,row) on the active map, if any
export function getZoneAt(col, row) {
  return MAPS[activeMapId].zones.find(z =>
    col >= z.col && col < z.col + z.w && row >= z.row && row < z.row + z.h) || null;
}

export function getTileType(col, row) {
  return isTileSolid(col, row) ? 'solid' : 'floor';
}

// The warp whose standing tile is (col,row) on the active map, if any
export function getWarpAt(col, row) {
  return MAPS[activeMapId].warps.find(w => w.col === col && w.row === row) || null;
}

// Leftovers for tiled maps (none use them now; kept so MapLayers still works)
export const tileUrl = (name) => `/maps/tiles/${name}.png`;
export const propUrl = (name) => `/maps/props/${name}.png`;
