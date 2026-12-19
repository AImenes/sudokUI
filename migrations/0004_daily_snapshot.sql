-- What has been published of each day's times (worker/daily.ts,
-- snapshotDue): the unassisted count the day's snapshot was taken at and
-- the coarse median it published, nothing else. Every public answer about
-- a day reads its median from here, so one new time never shows: the row
-- is taken afresh only when the day's unassisted count has reached the
-- published count plus ten (13, then 23). One row a day, aggregate like
-- daily_hist: no token, no time of arrival, nothing about any player.
-- Apply it BEFORE the Worker that reads it serves:
--   npx wrangler d1 migrations apply sudokui-db --remote
-- Until it is there, the summary answers 503 ("unavailable"); a time sent
-- meanwhile is counted and kept by the app to send again, as a repeat.
CREATE TABLE IF NOT EXISTS daily_snapshot (
  puzzle_no INTEGER NOT NULL PRIMARY KEY,
  count     INTEGER NOT NULL,  -- the unassisted count the snapshot was taken at
  median    INTEGER NOT NULL   -- the coarse median published, in seconds (src/content/dailies.ts, coarseMedian)
) WITHOUT ROWID;
