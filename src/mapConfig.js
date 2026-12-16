// Map configuration for the 2D RPG world: Raghav's room and the town outside.
//
// Each map is one painted background image (public/room.webp, public/town.webp)
// with a 20x15 grid laid over it. `grid` marks which cells are walls/furniture
// ('#') and which are walkable floor ('.'). Everything is placed by cell:
// (col, row), col 0-19 left to right, row 0-14 top to bottom.
//
// spots:  the player stands on (col,row) and presses A/E.
//         action = an existing activity id ('kitchen', 'bouldering', 'bike', ...)
//         lore   = lines shown one per press (his own stories come first)
//         album  = photo album to open (key of ALBUMS in content.js); with lore, only once it has entries
// floor:  where the player's feet can go (town only). `grid` is for NPC paths.
//         link   = URL opened in a new tab on A/E
// warps:  standing on (col,row) and walking `dir` (or pressing A/E) moves to
//         map `to`, arriving at (toCol,toRow) facing toDir
// bumps:  text shown when the player walks into a wall cell inside the rect
// zones:  named areas that flash a banner the first time you walk into them
// decor:  small extra props drawn over the painted background (kind: 'cards' | 'grave' | 'chair')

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
      '#####....#.#....####', // 8  ring light 2, camera table 3-4, desk 9-11, Raghav's chair at 10
      '#####.#.........####', // 9  ring light, camera table, partition at 6
      '###...######....####', // 10 hot takes jar 7, pool table 8-11, gaming chair
      '###..##.####....####', // 11 tripod foot at 5
      '##.#..#.####.......#', // 12 stool 3; way into the gaming nook 14-18
      '##..###.####.#.#####', // 13 basket 1, small table 4-5, trophy 14
      '####################', // 14 bottom wall
    ],
    // What stops the player, traced from the painting in its own pixels (1024 x 572):
    // [left, top, right, bottom] of each thing where it stands on the floor. All
    // other floor is walkable, and so are the beanbags and the couch.
    solids: [
      [0, 0, 1024, 175],      // back wall
      [118, 0, 334, 187],     // music table, record crate
      [140, 200, 193, 283],   // guitar
      [460, 0, 634, 187],     // kitchen
      [640, 0, 734, 181],     // bookshelf
      [963, 0, 1024, 268],    // back of the couch, right wall
      [442, 235, 619, 336],   // desk
      [508, 335, 552, 354],   // desk chair
      [785, 268, 1024, 400],  // gaming nook wall
      [1002, 400, 1024, 572],
      [868, 400, 943, 438],   // console shelf
      [800, 448, 850, 480],   // gaming chair
      [848, 502, 937, 552],   // console table
      [349, 364, 372, 572],   // partition
      [420, 440, 618, 546],   // pool table
      [738, 314, 776, 330],   // guestbook stand
      [378, 412, 410, 434],   // hot takes jar on its stool
      [724, 530, 756, 552],   // trophy
      [139, 336, 238, 402],   // camera table
      [150, 470, 198, 512],   // stool
      [42, 508, 106, 548],    // yarn basket
      [224, 492, 291, 552],   // small table
      [304, 505, 340, 548],   // plant
      [0, 552, 1024, 572],
    ],
    bumps: [
      { col: 2, row: 3, w: 5, h: 3, text: '🎵 Speakers, a guitar and a crate of records. The map hangs above them.' },
      { col: 8, row: 3, w: 6, h: 2, text: '🍳 [Kitchen]: Something always smells good here. Press A in front of it to cook.' },
      { col: 12, row: 1, w: 3, h: 4, text: '📚 [Bookshelf]: Manga, Hunter x Hunter volumes, and a pink plush keeping watch.' },
      { col: 8, row: 5, w: 3, h: 4, text: '💻 [Desk]: Three monitors, all running something. Stand to the right and press A.' },
      { col: 8, row: 10, w: 5, h: 5, text: '🎱 [Pool Table]: Racked and ready. Stand on its right side and press A.' },
      { col: 14, row: 7, w: 2, h: 2, text: '📖 [Guestbook]: Stand in front of it and press A to sign.' },
      { col: 16, row: 7, w: 4, h: 7, text: '🎮 [Gaming Nook]: TV, console and a very worn-in gaming chair.' },
      { col: 2, row: 8, w: 4, h: 6, text: '🎬 [Creator Corner]: Ring light, cameras and a basket of yarn.' },
    ],
    zones: [
      { id: 'music', name: 'MUSIC CORNER', icon: '🎵', col: 2, row: 4, w: 5, h: 2 },
      { id: 'kitchen', name: 'KITCHEN', icon: '🍳', col: 9, row: 4, w: 4, h: 2 },
      { id: 'lounge', name: 'ANIME LOUNGE', icon: '📚', col: 13, row: 4, w: 5, h: 3 },
      { id: 'deck', name: 'COMMAND DECK', icon: '💻', col: 7, row: 6, w: 6, h: 3 },
      { id: 'pool', name: 'POOL TABLE', icon: '🎱', col: 7, row: 10, w: 6, h: 4 },
      { id: 'craft', name: 'CREATOR & CRAFT CORNER', icon: '🧶', col: 1, row: 9, w: 5, h: 5 },
      { id: 'gaming', name: 'GAMING NOOK', icon: '🎮', col: 14, row: 10, w: 5, h: 4 },
    ],
    spots: [
      { id: 'panda-room', panda: true, col: 5.25, row: 12.4, title: 'Little Panda', symbol: '🐼', inspectPrompt: 'PICK UP', action: 'panda',
        dialogue: 'Something black and white is hiding here.' },
      { id: 'travel', col: 4, row: 5, title: 'Map on the Wall', symbol: '🗺️', inspectPrompt: 'LOOK AT THE MAP', action: 'travel',
        dialogue: 'Every pin is a story.' },
      {
        id: 'music', col: 6, row: 5, title: 'Record Crate', symbol: '🎵', inspectPrompt: 'LISTEN',
        dialogue: 'What is on repeat.',
        lore: [
          '🎵 The turntable is my favourite thing in the room. The guitar is a work in progress.',
          '🎵 Fairy lights on, headphones on, world off.',
        ],
      },
      { id: 'kitchen', col: 10, row: 5, title: 'Kitchen', symbol: '🍳', inspectPrompt: 'COOK FOOD', action: 'kitchen',
        dialogue: 'Something smells good.' },
      { id: 'fridge-raid', col: 11, row: 5, title: 'Suspicious Fridge', symbol: '🧊', inspectPrompt: 'OPEN FRIDGE', action: 'fridge-raid',
        dialogue: "Labelled 'DO NOT EAT'." },
      { id: 'anime', col: 13, row: 5, title: 'Bookshelf & Manga', symbol: '📚', inspectPrompt: 'MANGA TRIVIA', action: 'anime',
        dialogue: 'Test your anime lore.' },
      { id: 'bulletin', col: 14, row: 8, title: 'Guestbook', symbol: '📖', inspectPrompt: 'GUESTBOOK',
        action: 'bulletin', dialogue: 'Sign the guestbook.' },
      { id: 'room-cards', col: 18, row: 12, title: 'Card Table', symbol: '🃏', inspectPrompt: 'PICK A CARD', action: 'cards',
        dialogue: 'Pick a card.' },
      { id: 'computerglowing', col: 12, row: 7, title: 'Command Deck PC', symbol: '💻', inspectPrompt: 'OPEN PC', action: 'computerglowing',
        dialogue: 'My projects live here.' },
      { id: 'room-crochet', col: 3, row: 11, title: 'Crochet Basket', symbol: '🧶', inspectPrompt: 'LOOK INSIDE', action: 'album', album: 'crochet',
        dialogue: 'Things I made myself.' },
      { id: 'room-photos', col: 4, row: 10, title: 'Box of Memories', symbol: '📷', inspectPrompt: 'PULL ONE OUT', action: 'album', album: 'memories',
        dialogue: 'A photo at random.' },
      { id: 'now', col: 7.9, row: 7, title: 'Sticky Note', symbol: '📝', inspectPrompt: 'READ NOTE', action: 'now',
        dialogue: 'What I am up to these days.' },
      { id: 'takes', col: 7, row: 9, title: 'Jar of Hot Takes', symbol: '🌶️', inspectPrompt: 'TAKE ONE', action: 'takes',
        dialogue: 'Opinions nobody asked for.' },
      { id: 'trophies', col: 14, row: 12, title: 'The Trophy', symbol: '🏆', inspectPrompt: 'READ THE NAMES', action: 'trophies',
        dialogue: 'Who beat me on Real Life?' },
      { id: 'fails', col: 15.5, row: 4, title: 'Wall of Failure', symbol: '🖼️', inspectPrompt: 'LOOK', action: 'album', album: 'fails',
        dialogue: 'A gallery of trying stuff.' },
      { id: 'pool', col: 12, row: 11, title: '8-Ball Pool', symbol: '🎱', inspectPrompt: 'PLAY POOL', action: 'pool',
        dialogue: 'One quick frame?' },
      {
        id: 'room-poster', col: 17.7, row: 4, title: 'Football Poster', symbol: '⚽', inspectPrompt: 'READ',
        dialogue: 'Barça since forever.',
        lore: [
          '⚽ Barça, because Messi.',
          '⚽ The real pitch is outside: out the door, across the path, top right.',
        ],
      },
      {
        id: 'room-gaming', col: 17, row: 11, title: 'Gaming Nook', symbol: '🎮', inspectPrompt: 'READ',
        dialogue: 'One more match…',
        lore: [
          '🎮 On the PS4: FIFA 17. Not the newest one. The one I had, so the best one.',
          '🎮 Also on the PS4: Jump Force. Goku, Luffy and Naruto in one fight, no further questions.',
          '📱 On the phone: Clash of Clans. The builder has been "almost done" for years.',
          '📱 Also BGMI and Clash Royale. House rule: one more match means three more matches.',
        ],
      },
    ],
    decor: [
      { kind: 'cards', col: 17.5, row: 12.75 },
      { kind: 'chair', col: 10, row: 8 }, // covers Raghav's lower half while he sits at the desk
    ],
    warps: [
      { col: 7, row: 4, dir: 'up', to: 'town', toCol: 3, toRow: 6, toDir: 'down', label: 'GO OUTSIDE' },
      { col: 8, row: 4, dir: 'up', to: 'town', toCol: 3, toRow: 6, toDir: 'down', label: 'GO OUTSIDE' },
    ],
  },

  town: {
    name: 'B-TOWN', icon: '🌳',
    background: '/town.webp',
    grid: [
      '####################', // 0  trees, roofs
      '####################', // 1  house, terrace, pitch
      '#######.#..#########', // 2  terrace deck in front of the bench 9-10
      '#######.#...#......#', // 3  terrace deck; top of the stairs at 11; pitch 13-18
      '#######.###.#......#', // 4  house 1-5, motorcycle 6, terrace stairs 11
      '#######.###.#......#', // 5  stairs down to the path
      '#............####.##', // 6  path; fence + bench on the right, pitch gate at 17
      '#........##.........', // 7  path; chai stall 9-10
      '##...###.##........#', // 8  bush, quest board 5-6, mailbox 7
      '#.##.....##.....####', // 9  boulder 2-3, stools 9-10, tent 16-18
      '#.##..##.##...######', // 10 bench 6-7, log 14-15
      '#.##..##..#...##...#', // 11 parallel bars 6-7, grave 10, log 14, campfire 15
      '#.....##.##........#', // 12 crash pad 1-5, bushes 9-10
      '###########..#######', // 13 fence, path gap 11-12
      '####################', // 14 hedge
    ],
    floor: [
      //ABCDEFGHIJKLMNOPQRST     the letters and numbers the grid overlay shows
      '####################', // 1
      '####################', // 2
      '#######.#..#########', // 3  terrace
      '#######.#...#......#', // 4  terrace, pitch
      '#######.###.#......#', // 5
      '#######.###.#......#', // 6
      '#.............###.##', // 7  N open up to the pitch fence
      '#...................', // 8
      '#....###.##.........', // 9  beach road, quest board, post box, stall counter
      '#...............##.#', // 10 tent 16-17
      '#.##..........####.#', // 11 boulder, log, tent
      '#.##..##..#....#...#', // 12 bars 6-7, grave at K, campfire 15
      '#..................#', // 13
      '###########..#######', // 14 way out between the walls
      '####################', // 15
    ],
    solids: [
      [614, 229, 870, 240],   // pitch fence
    ],
    bumps: [
      { col: 1, row: 0, w: 5, h: 6, text: "🏠 Raghav's house. The front door is in the middle." },
      { col: 6, row: 4, w: 1, h: 2, text: '🏍️ His red motorcycle. Stand next to it and press A to ride.' },
      { col: 8, row: 0, w: 4, h: 6, text: '🌙 The rooftop terrace. Take the stairs on the right side.' },
      { col: 12, row: 0, w: 8, h: 7, text: '⚽ The pitch. The gate is on the right side.' },
      { col: 5, row: 8, w: 2, h: 1, text: '📌 The quest board. Stand below it and press A.' },
      { col: 7, row: 8, w: 1, h: 1, text: '📮 A red post box.' },
      { col: 9, row: 7, w: 2, h: 3, text: '☕ The tapri. Stand on its right side and press A to order.' },
      { col: 10, row: 11, w: 1, h: 1, text: '🪦 A small grave. Stand to its right and press A to read the note.' },
      { col: 2, row: 9, w: 2, h: 3, text: '🧗 The boulder. Stand to its right and press A to climb.' },
      { col: 16, row: 9, w: 3, h: 2, text: '⛺ A tent, pitched for the next trek.' },
    ],
    zones: [
      { id: 'park', name: 'CALISTHENICS (HANGING) PARK', icon: '🏋️', col: 1, row: 9, w: 7, h: 4 },
      { id: 'chai', name: 'THE TAPRI', icon: '☕', col: 8, row: 8, w: 4, h: 3 },
      { id: 'camp', name: 'CAMP CORNER', icon: '⛺', col: 13, row: 9, w: 6, h: 4 },
      { id: 'pitchside', name: 'PITCHSIDE', icon: '⚽', col: 13, row: 7, w: 6, h: 2 },
    ],
    spots: [
      { id: 'panda-town', panda: true, col: 8.95, row: 2.4, title: 'Little Panda', symbol: '🐼', inspectPrompt: 'PICK UP', action: 'panda',
        dialogue: 'Someone is enjoying the view.' },
      { id: 'bike', col: 7, row: 5, title: 'Red Motorcycle', symbol: '🏍️', inspectPrompt: 'RIDE', action: 'bike',
        dialogue: 'Tuned and ready.' },
      {
        id: 'town-rooftop', col: 10, row: 2, title: 'Rooftop Bench', symbol: '🌙', inspectPrompt: 'READ',
        dialogue: 'Best view in town.',
        lore: [
          '🌙 The best view in B-Town. Great for sunsets, better for stars.',
          '🌙 Two seats. Only one ever gets used.',
          '🌙 Someday the other seat gets a story too.',
        ],
      },
      {
        id: 'town-quest', col: 6, row: 9, title: 'Quest Board', symbol: '📌', inspectPrompt: 'READ',
        dialogue: 'A few notices are pinned here.',
        rotate: true, // the next notice comes up by itself
        lore: [
          '📌 LOST: three little pandas. One in the room, one in town, one at the beach.',
          '📌 WANTED: anyone who can beat Raghav at pool on Real Life. Your name goes on the trophy.',
          '📌 WARNING: someone sells boiled corn at the beach. Stay strong.',
          '📌 1v1 football, every day, on the pitch up the road. Loser buys the chai.',
          '📌 FOUND: one cat on a keyboard. It does not want to be picked up. Please stop asking.',
          '📌 TRAVEL NOTICE: the ship to abroad is delayed. Reason: money.',
          '📌 DELIVERY JOB: one chai, from the tapri to Raghav. Pay: respect.',
        ],
      },
      {
        id: 'town-mailbox', col: 8, row: 8, title: 'Post Box', symbol: '📮', inspectPrompt: 'SAY HI',
        dialogue: 'Letters go straight to me.',
        link: 'https://www.instagram.com/vvahgarrf/',
        linkDone: '📮 Opened @vvahgarrf on Instagram in a new tab. Say hi!',
      },
      { id: 'town-chai', col: 11, row: 9, title: 'The Tapri', symbol: '☕', inspectPrompt: 'ORDER', action: 'tapri',
        dialogue: 'Cutting chai, the boys.' },
      {
        id: 'town-grave', quest: 'grave', col: 11, row: 11, title: 'R.I.P. @frraghavv', symbol: '🪦', inspectPrompt: 'PAY RESPECTS',
        dialogue: 'My old Instagram rests here.',
        lore: [
          '🪦 "Meta, unban @frraghavv. I literally did nothing wrong."',
          '🪦 R.I.P. @frraghavv. Gone, but still waiting for the appeal.',
        ],
      },
      { id: 'bouldering', col: 4, row: 10, title: 'Climbing Boulder', symbol: '🧗', inspectPrompt: 'CLIMB', action: 'bouldering',
        dialogue: 'My best is a V4. So far.' },
      {
        id: 'town-workout', col: 5, row: 11, title: 'The Hanging Bar', symbol: '🏋️', inspectPrompt: 'HANG', energy: -5, quest: 'hang',
        dialogue: 'Calisthenics, sort of.',
        lore: [
          '🏋️ You hang on the bar. That is it. That is the workout.',
          "🏋️ I like to hang on the bar and call it calisthenics, because I don't really do, do it.",
          '🏋️ Personal best: hanging until someone asks what I am doing.',
        ],
      },
      { id: 'tacticboard', col: 16, row: 7, title: '1v1 Challenge', symbol: '⚽', inspectPrompt: 'CHALLENGE 1V1', action: 'tacticboard',
        dialogue: 'Fancy a 1v1?' },
      {
        album: 'football', // opens his football photos once there are any
        id: 'town-dugout', col: 14, row: 7, title: 'Pitchside Bench', symbol: '🔟', inspectPrompt: 'READ',
        dialogue: 'Someone carved a 10 here.',
        lore: [
          "🔟 Leo Messi: Barcelona from 2004 to 2021, the club's all-time top scorer with 672 goals.",
          '🔟 8 March 2017: Barça 6–1 PSG. Down 4–0 from the first leg, Sergi Roberto scored the sixth in the 95th minute.',
          '🔟 Every weekend game here ends with someone claiming they did a Messi.',
        ],
      },
      { id: 'trekking', col: 17, row: 11, title: 'Camp Corner', symbol: '⛺', inspectPrompt: 'CAMPFIRE STORY', action: 'trekking',
        dialogue: 'Sit down for a story.' },
    ],
    decor: [
      { kind: 'grave', col: 10, row: 11 },
    ],
    warps: [
      { col: 3, row: 6, dir: 'up', to: 'room', toCol: 7, toRow: 5, toDir: 'down', label: 'GO HOME' },
      { col: 19, row: 7, dir: 'right', to: 'beach', toCol: 1, toRow: 9, toDir: 'right', label: 'GO TO THE BEACH' },
      // the road is wider than one square: these two lead there as well, without an arrow
      { col: 19, row: 6, dir: 'right', to: 'beach', toCol: 1, toRow: 9, toDir: 'right', label: 'GO TO THE BEACH', quiet: true },
      { col: 19, row: 8, dir: 'right', to: 'beach', toCol: 1, toRow: 9, toDir: 'right', label: 'GO TO THE BEACH', quiet: true },
    ],
  },

  // The road out of town on the right leads here
  beach: {
    name: 'SUNSET BEACH', icon: '🌅',
    background: '/beach.webp',
    sunset: true, // always golden hour, so no night tint
    raghav: { col: 9.6, row: 7.5, dir: 'up', sitting: true }, // on the rocks, watching the sun
    grid: [
      '####################', // 0  sky
      '####################', // 1
      '####################', // 2
      '####################', // 3  the sun
      '####################', // 4  sea
      '####################', // 5
      '####################', // 6
      '####################', // 7  ship, stall roof
      '#.###########.####.#', // 8  palm 2, gangway 5, sign 7, rocks 8-11, deck chairs 11-13, stall 14-17, palm 18
      '..........####......', // 9
      '#..................#', // 10
      '##.#.##........##..#', // 11 signpost, sand town hall, umbrella
      '#######........##..#', // 12
      '#..................#', // 13
      '####################', // 14 grass
    ],
    floor: [
      //ABCDEFGHIJKLMNOPQRST
      '####################', // 1
      '####################', // 2
      '####################', // 3
      '####################', // 4
      '####################', // 5
      '####################', // 6
      '####################', // 7
      '####################', // 8
      '...................#', // 9  wet sand
      '...................#', // 10 the way in from town
      '...................#', // 11
      '#..................#', // 12
      '#..................#', // 13
      '#..................#', // 14
      '####################', // 15
    ],
    solids: [
      [128, 300, 168, 332],   // left palm
      [930, 300, 968, 340],   // right palm
      [262, 280, 308, 332],   // gangway
      [370, 320, 390, 362],   // the sign
      [434, 310, 592, 372],   // rocks
      [596, 330, 718, 392],   // deck chairs
      [50, 440, 72, 484],     // signpost
      [718, 290, 896, 382],   // bhutta stall
      [138, 420, 284, 506],   // sand town hall
      [290, 470, 308, 494],   // bucket
      [780, 408, 872, 478],   // umbrella
      [968, 310, 1024, 392],  // rocks
      [984, 490, 1024, 572],
    ],
    bumps: [
      { col: 3, row: 3, w: 6, h: 6, text: '🛳️ M.V. Videsh. Sails everywhere. Just not with you on it.' },
      { col: 8, row: 8, w: 3, h: 2, text: '🪨 Raghav\'s rocks. Stand just below and press A.' },
      { col: 11, row: 8, w: 3, h: 2, text: '🌅 Two deck chairs. Stand below them and press A.' },
      { col: 0, row: 10, w: 2, h: 3, text: '🪧 A signpost. Stand to its right and press A.' },
      { col: 14, row: 6, w: 4, h: 4, text: '🌽 The bhutta stall. Stand in front of it and press A.' },
      { col: 2, row: 10, w: 4, h: 4, text: '🏰 A Town Hall made of sand. Stand to its right and press A.' },
      { col: 15, row: 10, w: 2, h: 3, text: '⛱️ Shade, and a towel nobody has folded since 2022.' },
      { col: 0, row: 0, w: 20, h: 8, text: '🌊 The sea. Warm, shiny, and you did not bring a towel.' },
    ],
    zones: [
      { id: 'rocks', name: 'THE QUIET ROCKS', icon: '🪨', col: 8, row: 9, w: 3, h: 3 },
      { id: 'sunset', name: 'SUNSET SEATS', icon: '🌅', col: 11, row: 9, w: 3, h: 3 },
      { id: 'bhutta', name: 'BHUTTA STALL', icon: '🌽', col: 14, row: 9, w: 4, h: 2 },
      { id: 'boat', name: 'INTERNATIONAL DEPARTURES', icon: '🛳️', col: 3, row: 8, w: 5, h: 2 },
    ],
    spots: [
      { id: 'panda-beach', panda: true, col: 17.6, row: 12.6, title: 'Little Panda', symbol: '🐼', inspectPrompt: 'PICK UP', action: 'panda',
        dialogue: 'Someone is waiting for the high tide.' },
      {
        id: 'beach-rocks', quest: 'sunset', col: 9, row: 9.7, promptBelow: true, // above, it would cover him
        title: "Raghav's Rocks", symbol: '🪨', inspectPrompt: 'SIT DOWN',
        dialogue: 'The best view is from here.',
        lore: ['🌅 You sit down next to him. He nods at the sun and says nothing for a while.'],
      },
      {
        id: 'beach-sunset', col: 12.3, row: 10.1, title: 'Sunset Seats', symbol: '🌅', inspectPrompt: 'WATCH THE SUNSET',
        dialogue: 'Two chairs, one sunset.',
        lore: [
          '🌅 It is always sunset here. My world, my rules.',
          '🌅 Two chairs. The red one is mine. The other one is yours.',
          '🌅 You sit for a while. Nothing happens. It is perfect.',
        ],
      },
      {
        id: 'beach-corn', col: 14.2, row: 9.8, title: 'Bhutta & Kairi', symbol: '🌽', inspectPrompt: 'ORDER', action: 'beach-stall',
        dialogue: 'Fresh off the coals.',
      },
      {
        id: 'beach-boat', quest: 'ship', col: 5.1, row: 9, title: 'Ship to Abroad', symbol: '🛳️', inspectPrompt: 'BUY A TICKET',
        dialogue: 'The sign says closed.',
        lore: [
          '🛳️ M.V. Videsh. Dubai, Tokyo, Barcelona. Boarding closed due to financial reasons.',
          '🛳️ You check your pockets. I check mine. We both go back to the beach.',
        ],
      },
      {
        id: 'beach-sign', col: 1.4, row: 11.4, title: 'Beach or Hills?', symbol: '🪧', inspectPrompt: 'READ SIGN',
        dialogue: 'It points both ways.',
        lore: [
          '🪧 Beach this way, hills that way. Why choose one when you can have both?',
          '🪧 Someone scratched under it: "Trek in the morning, sunset by evening. Maharashtra allows it."',
        ],
      },
      {
        id: 'beach-townhall', col: 6, row: 11, title: 'Sand Town Hall', symbol: '🏰', inspectPrompt: 'INSPECT BASE',
        dialogue: 'Clash of Clans, beach edition.',
        lore: [
          '🏰 My Town Hall, in sand. Clash of Clans taught me walls, patience and waiting for builders.',
          '🏰 Upgrade time: 14 days. Or until the next wave.',
          '🏰 Please do not raid it. The shield runs out at high tide.',
        ],
      },
    ],
    decor: [
      { kind: 'glints', col: 9.5, row: 4.6 },
    ],
    warps: [
      { col: 0, row: 9, dir: 'left', to: 'town', toCol: 18, toRow: 7, toDir: 'left', label: 'BACK TO TOWN' },
      // the same way out, a step above and below it (no arrow)
      { col: 0, row: 8, dir: 'left', to: 'town', toCol: 18, toRow: 7, toDir: 'left', quiet: true },
      { col: 0, row: 10, dir: 'left', to: 'town', toCol: 18, toRow: 7, toDir: 'left', quiet: true },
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
  Object.entries(MAP_DEFS).map(([id, def]) => [id, { id, ...def, solid: buildSolid(def) }])
);

let activeMapId = 'room';
export const setActiveMap = (id) => { activeMapId = id; };

const solidOn = (mapId, col, row) =>
  col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS || MAPS[mapId].solid.has(`${col},${row}`);

// The room's grid, whatever map is active. Raghav's NPC walks on this one, so he
// stays off the furniture the player can climb on.
export const isRoomTileSolid = (col, row) => solidOn('room', col, row);

// Collision on any map by id (used for NPCs walking around town)
export const isMapTileSolid = (mapId, col, row) => solidOn(mapId, col, row);

// Where the feet are, in cells below the player's position (its waist)
export const FEET = 0.4;

// The room's left wall slants in the painting but is straight in 3D, where the
// corner beside the window is real floor.
let straightWalls = false;
export const setStraightWalls = (on) => { straightWalls = on; };

// Can't the player be at this exact point? (col/row are fractional)
// The town checks its `floor` squares, the room its walls; both their `solids`.
export function isBlocked(mapId, col, row, margin = 0) {
  const { solids, floor } = MAPS[mapId];
  const feet = row + FEET;
  if (floor) {
    const r = 0.23 + margin;
    const open = (c, f) => floor[Math.floor(f)]?.[Math.floor(c)] === '.';
    if (![col - r, col + r].every(c => open(c, feet - 0.25 - margin) && open(c, feet + 0.05))) return true;
  }
  const x = (col / MAP_COLS) * 1024, y = (feet / MAP_ROWS) * 572;
  const half = 8 + margin * 51;
  if (!floor && x - half < (straightWalls ? 45 : 104 - (y - 300) * 0.325)) return true; // left wall
  return solids.some(([l, t, r, b]) => x + half > l && x - half < r && y > t - margin * 38 && y < b + margin * 38);
}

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

// The warp whose standing tile holds the player at (col,row), if any. In town the
// feet can go right up to the house, which lifts the waist just above the tile.
export function getWarpAt(col, row) {
  const c = Math.floor(col), r = Math.floor(row + (MAPS[activeMapId].floor ? 0.35 : 0));
  return MAPS[activeMapId].warps.find(w => w.col === c && w.row === r) || null;
}
