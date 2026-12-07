-- Every day's games, kept (worker/gameDays.ts): Workers Analytics Engine
-- keeps the app's lines three months, so /admin keeps one row per closed
-- UTC day here, with that day's games, everyone's together, and nothing
-- else: no player, no device, no country, no version. Applied with
--   npx wrangler d1 migrations apply sudokui-db --remote
-- The Worker runs the same statement before it reads or writes the table,
-- so it works before this is applied; running it again changes nothing.
CREATE TABLE IF NOT EXISTS game_days (
  day                TEXT    NOT NULL PRIMARY KEY, -- the UTC day, 2026-12-06
  begun              INTEGER NOT NULL DEFAULT 0,   -- games begun, practice apart (the dashboard's Starts)
  completed          INTEGER NOT NULL DEFAULT 0,   -- games completed and sent live, practice apart (its Completed)
  completed_offline  INTEGER NOT NULL DEFAULT 0,   -- games completed that an opted-in device kept offline and sent later, practice apart
  practice_begun     INTEGER NOT NULL DEFAULT 0,   -- practice puzzles begun
  practice_completed INTEGER NOT NULL DEFAULT 0    -- practice puzzles completed, live and kept offline
) WITHOUT ROWID;
