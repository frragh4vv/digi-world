CREATE TABLE guestbook (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  class TEXT NOT NULL,
  colors TEXT NOT NULL,               -- JSON: { hat, shirt, pants, skin, ... }
  review TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0,  -- set to 1 to take an entry off the wall
  created_at INTEGER NOT NULL         -- ms since epoch
);
