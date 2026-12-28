/**
 * "Visits from YouTube" on the dashboard (admin.ts), from version 2.2.3:
 * the landings whose word is `youtube` (telemetry.ts, landingWord), and
 * which of sudokUI's own videos their link stood under (landingVideo, the
 * sixth blob), each over the last whole day, the last 7 against the 7
 * before and the last 28 against the 28 before; and the links that say so,
 * ready to copy.
 *
 * Until YOUTUBE_FROM the same visits were counted as `social`, where
 * nothing tells them apart. A comparison that reaches back to that day or
 * past it would show a rise that is only the new word, so it shows none
 * and says why (youtubeOf). No percentages: the counts are small.
 *
 * One small query of its own, after the pattern of the landings by word
 * (adminMore.ts, landingDaysQuery); one that fails leaves the block saying
 * so, with its links still there.
 */
import type { Lang } from '../src/state/settings';
import { HOME_LANGS, SITE, homePath } from '../src/content/home';
import { DATASET } from './adminModel';
import { change, dayInWords, num, youtubeSince } from './adminInsights';
import { moreRowsOf, type MoreEnv, type MoreRow } from './adminMore';
import { cue, esc, type Block } from './adminHtml';
import { VIDEOS, videoTag, type Video } from './telemetry';

/** the block's two spans, in whole UTC days before today, each set against as many days before it */
export const YOUTUBE_SPANS = [7, 28] as const;
/** the whole days read: the longer span twice */
export const YOUTUBE_DAYS = 2 * YOUTUBE_SPANS[1];

/** YouTube's landings per UTC day and video (blob6: a short name of VIDEOS, empty when no video was named) */
export const youtubeQuery = () =>
  [
    "SELECT toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, blob6 AS video, SUM(_sample_interval * double2) AS n",
    `FROM ${DATASET}`,
    `WHERE timestamp > NOW() - INTERVAL '${YOUTUBE_DAYS + 1}' DAY AND index1 = 'landing' AND blob5 = 'youtube'`,
    'GROUP BY day, video ORDER BY day FORMAT JSON'
  ].join(' ');

/** the columns the block reads of the query's answer */
export const YOUTUBE_COLUMNS = ['day', 'video'];

/** some whole days, and as many before them; `before` is null when those days reach back to the day the word came or past it, as they cannot be compared */
export interface Span {
  now: number;
  before: number | null;
}

/** one row: a video of ours, '' for YouTube with no video named, or 'all' */
export interface YoutubeRow {
  video: string;
  /** the last whole day */
  day: number;
  /** YOUTUBE_SPANS, in their order */
  spans: Span[];
}

export interface Youtube {
  /** the UTC day YouTube got its own word (adminInsights.ts, youtubeSince) */
  since: string;
  /** each of our videos, then no video named, then anything else the data holds */
  rows: YoutubeRow[];
  all: YoutubeRow;
  /** the first UTC day each span can be compared on, null once it can */
  from: (string | null)[];
}

const DAY_MS = 86_400_000;
const dayAt = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** the block's numbers from the answer's rows; null when the query failed */
export function youtubeOf(now: Date, rows: MoreRow[] | null): Youtube | null {
  if (!rows) return null;
  const today = now.toISOString().slice(0, 10);
  const seen = rows.filter((r) => r.n > 0).map((r) => ({ day: r.day.slice(0, 10), video: r.video, n: r.n }));
  const since = youtubeSince(seen.map((r) => r.day).sort()[0]);
  // a span and the one before it can be compared once both lie wholly after
  // that day, which itself began under the old word
  const fair = (span: number) => dayAt(today, -2 * span) > since;
  const row = (video: string, counts: (video: string) => boolean): YoutubeRow => {
    /** the landings of the whole days from `back` to `until` days before today */
    const sum = (back: number, until: number) =>
      seen.reduce((a, r) => (counts(r.video) && r.day >= dayAt(today, -back) && r.day <= dayAt(today, -until) ? a + r.n : a), 0);
    return {
      video,
      day: sum(1, 1),
      spans: YOUTUBE_SPANS.map((span) => ({ now: sum(span, 1), before: fair(span) ? sum(2 * span, span + 1) : null }))
    };
  };
  const others = [...new Set(seen.map((r) => r.video))].filter((v) => v && !(VIDEOS as readonly string[]).includes(v)).sort();
  return {
    since,
    rows: [...VIDEOS, '', ...others].map((video) => row(video, (v) => v === video)),
    all: row('all', () => true),
    from: YOUTUBE_SPANS.map((span) => (fair(span) ? null : dayAt(since, 2 * span + 1)))
  };
}

// ---- the block ----------------------------------------------------------------------

/** each of our videos, as the block and the links name it (telemetry.ts, VIDEOS) */
export const VIDEO_LABELS: Record<Video, string> = {
  app: 'The film that presents the app',
  rating: 'The film about the ratings',
  short: 'The Short about the ratings',
  lesson: 'Tutorials'
};
const LANG_LABELS: Record<Lang, string> = { en: 'English', nb: 'Norwegian', es: 'Spanish', de: 'German', fr: 'French' };

/** the link to post under a video: the home page in a language, with the video's tag */
export const videoLink = (video: Video, lang: Lang) => `${SITE}${homePath(lang)}?utm_source=${videoTag(video)}`;

/**
 * The links, closed until opened; a click or a tap on one selects all of it
 * (adminHtml.ts, .pick), and on an iPhone, where a tap selects nothing, a
 * long press does, so they need no script. No numbers, so the page as
 * text leaves them out (adminText.ts, no-text)
 */
const links = () => `    <details class="rest no-text"><summary>Links to copy, for each video and language</summary>
    <p class="meta">A click or a tap on a link selects all of it; on an iPhone or iPad, press and hold. Put it in the video's description. Nobody can tap a link in a Short's description or comments, so the Short's own link goes on the channel's page.</p>
    <div class="wide"><table class="labels">
      <thead><tr><th>Video</th><th class="links">Links</th></tr></thead>
      <tbody>
${VIDEOS.map((v) => `      <tr><td>${esc(VIDEO_LABELS[v])}</td><td class="links">${HOME_LANGS.map((lang) => `<div>${LANG_LABELS[lang]} <code class="pick">${esc(videoLink(v, lang))}</code></div>`).join('')}</td></tr>`).join('\n')}
      </tbody>
    </table></div>
    </details>`;

/** which comparisons wait, and until when; '' once both can be made */
function waiting(y: Youtube): string {
  const days = YOUTUBE_SPANS.flatMap((span, i) => (y.from[i] ? [`on ${dayInWords(y.from[i]!)} for the ${span} days`] : []));
  return days.length
    ? `    <p class="meta">A dash means there is no fair comparison yet: the earlier days reach back to ${dayInWords(y.since)} or before. The comparison starts ${days.join(' and ')}.</p>\n`
    : '';
}

/** the block: a row a video, the visits that named none, and all of them; a query that failed says so, and the links are there all the same */
export function youtubeBlock(y: Youtube | null): Block {
  const title = 'Visits from YouTube';
  if (!y) return { title, body: `<p class="meta">The analytics API could not be read for this table.</p>\n${links()}`, failed: true };
  const label = (video: string) => (video === '' ? 'YouTube, no video named' : (VIDEO_LABELS[video as Video] ?? video));
  const tr = (name: string, r: YoutubeRow) =>
    `      <tr><td>${esc(name)}</td><td>${num(r.day)}</td>${r.spans.map((s) => `<td>${num(s.now)}</td><td>${s.before === null ? '—' : num(s.before)}</td><td>${s.before === null ? '—' : change(s.now - s.before)}</td>`).join('')}</tr>`;
  const heads = ['Video', 'Last whole day', ...YOUTUBE_SPANS.flatMap((span) => [`Last ${span} days`, `${span} before`, 'Change'])];
  const since = dayInWords(y.since);
  return {
    title,
    note: `YouTube has had a word of its own since ${since}. Before that, its visits were counted with the other social sites.`,
    body: `${cue(heads.length)}    <div class="wide"><table class="labels">
      <thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>
${[...y.rows.map((r) => tr(label(r.video), r)), tr('All from YouTube', y.all)].join('\n')}
      </tbody>
    </table></div>
${waiting(y)}${links()}`,
    about: [
      `A visit is a landing: the server saw someone open sudokui.app from outside the site, on a home page, a share page, a door's address or the calendar's page. It is YouTube's when the browser reports YouTube's address, or when it reports nothing or only an Android app's name and the link carries a YouTube tag (utm_source=youtube, or a video's). With no tag, the YouTube app's own name on Android counts too. Which video is read from the tag alone (${VIDEOS.map(videoTag).join(', ')}), so another channel's link, or one of ours with no tag, is in YouTube, no video named. A tagged link opened from another site, such as Reddit, counts as that site and names no video.`,
      `Not in the numbers: a browser that already holds sudokUI answers a home page or a share page itself, so the server never sees it (the calendar's page is the exception). Many apps report nothing, and a link with no tag opened from one is under No referrer. Links in a Short's description or comments cannot be tapped on YouTube, so its viewers are counted only when they go on to a link on the channel or under a related film, and then by that link's tag. The Short's own link on the channel's page counts as the Short's for anyone who taps it there, and a tagged link passed on, in a chat for example, still counts as its video's.`,
      `These are visits, not people: one person can count more than once. Nothing ties a visit to a game, so the block cannot say whether anyone played.`,
      `Whole UTC days before today. The calendar's page is in these numbers, while Where landings came from, above, leaves it to the Christmas section. Visits from before ${since} stay with the other social sites, as nothing tells them apart. Two periods are compared once both lie wholly after that day. docs/link-tags.md has the tags for the other places.`
    ],
    aboutTitle: 'How visits from YouTube are counted'
  };
}

/** runs the block's query; a query that fails leaves the block saying so */
export async function youtubeFor(env: MoreEnv, now: Date, doFetch: typeof fetch, api: string): Promise<Youtube | null> {
  try {
    const res = await doFetch(api, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.ADMIN_TOKEN}`, 'content-type': 'text/plain; charset=utf-8' },
      body: youtubeQuery()
    });
    if (!res.ok) return null;
    return youtubeOf(now, moreRowsOf(JSON.parse(await res.text()), YOUTUBE_COLUMNS));
  } catch {
    return null;
  }
}
