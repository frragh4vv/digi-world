-- Visitors who beat Raghav on the Real Life level
CREATE TABLE trophies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  game TEXT NOT NULL,                 -- 'pool' | 'football'
  hidden INTEGER NOT NULL DEFAULT 0,  -- set to 1 to take a name off the shelf
  created_at INTEGER NOT NULL         -- ms since epoch
);
