-- A visitor's saved character. They get back in with a save code; only its hash is kept.
CREATE TABLE players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code_hash TEXT NOT NULL UNIQUE,     -- SHA-256 of the save code
  name TEXT NOT NULL,
  look TEXT NOT NULL,                 -- JSON: { hat, shirt, pants, skin, ... }
  progress TEXT NOT NULL,             -- JSON: { "cat": 3, "corn.bhutta": 1, ... }, see src/quests.js
  quests INTEGER NOT NULL DEFAULT 0,  -- side quests done, shown in the guestbook
  created_at INTEGER NOT NULL,        -- ms since epoch
  updated_at INTEGER NOT NULL
);
-- Who signed. Empty for notes from before saved characters.
ALTER TABLE guestbook ADD COLUMN player_id INTEGER REFERENCES players(id);
