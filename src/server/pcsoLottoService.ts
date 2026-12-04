export interface SwertresDayHistory {
  date: string;
  isoDate: string;
  draw2pm: string | null;
  draw5pm: string | null;
  draw9pm: string | null;
}

export interface Ez2DayHistory {
  date: string;
  isoDate: string;
  draw2pm: string | null;
  draw5pm: string | null;
  draw9pm: string | null;
}

export interface MajorLottoDrawResult {
  game: string;
  shortCode: string;
  drawDate: string;
  combination: string;
  numbers: string[];
  jackpot: string;
  winners: string;
  pending: boolean;
}

export interface PcsoDailyBundle {
  date: string;
  isoDate: string;
  swertres: {
    draw2pm: string | null;
    draw5pm: string | null;
    draw9pm: string | null;
  };
  ez2: {
    draw2pm: string | null;
    draw5pm: string | null;
    draw9pm: string | null;
  };
  majorLotto: MajorLottoDrawResult[];
}

export interface PcsoLiveSnapshot {
  fetchedAt: string;
  source: string;
  swertresLatest: {
    drawTime: string;
    digits: [number, number, number];
    combination: string;
    drawDate: string;
    publishedAt: string;
    publishedIso: string;
    isLive: boolean;
  };
  ez2Latest: {
    drawTime: string;
    numbers: [string, string];
    combination: string;
    drawDate: string;
    publishedAt: string;
  };
  majorLottoLatest: MajorLottoDrawResult[];
  swertresLast5Days: SwertresDayHistory[];
  ez2Last5Days: Ez2DayHistory[];
  last5DaysCombined: PcsoDailyBundle[];
}

interface WpPostSummary {
  slug?: string;
  date?: string;
  modified?: string;
  title?: { rendered?: string };
  content?: { rendered?: string };
}

const UPSTREAM_BASE = 'https://www.lottopcso.com/wp-json/wp/v2/posts';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes
const FORCE_REFRESH_COOLDOWN_MS = 15 * 1000; // 15 seconds

let cachedSnapshot: PcsoLiveSnapshot | null = null;
let cachedAtMs = 0;
let inFlightPromise: Promise<PcsoLiveSnapshot> | null = null;

const MONTH_NAMES_LOWER = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, '-')
    .replace(/&#8230;|&hellip;/gi, '...')
    .replace(/&#8369;/gi, '₱')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTableRows(html: string): string[][] {
  const trMatches = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  const rows: string[][] = [];
  for (const tr of trMatches) {
    const cellMatches = tr.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/gi) || [];
    if (cellMatches.length === 0) continue;
    const cells = cellMatches.map((cell) =>
      decodeHtmlEntities(cell.replace(/<[^>]+>/g, ' '))
    );
    if (cells.some((c) => c.length > 0)) {
      rows.push(cells);
    }
  }
  return rows;
}

function parseDateToIsoAndDisplay(raw: string): { isoDate: string; displayDate: string } | null {
  const clean = raw.replace(/\./g, '').replace(/\s+/g, ' ').trim();
  const match = clean.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (!match) return null;
  const monthToken = match[1].toLowerCase();
  const dayNum = Number(match[2]);
  const yearNum = Number(match[3]);
  if (!Number.isFinite(dayNum) || !Number.isFinite(yearNum) || dayNum < 1 || dayNum > 31) {
    return null;
  }
  const monthIdx = MONTH_NAMES_LOWER.findIndex(
    (m, idx) => m === monthToken || MONTH_SHORT[idx].toLowerCase() === monthToken
  );
  if (monthIdx === -1) return null;
  const isoDate = `${yearNum}-${String(monthIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
  const displayDate = `${MONTH_SHORT[monthIdx]} ${dayNum}, ${yearNum}`;
  return { isoDate, displayDate };
}

function normalizeSwertresCell(raw: string | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim();
  if (!clean || clean === '-' || /stand\s*by|pending|n\/a/i.test(clean)) return null;
  const m = clean.match(/(\d)\s*[-–]\s*(\d)\s*[-–]\s*(\d)/);
  if (!m) return null;
  return `${m[1]}-${m[2]}-${m[3]}`;
}

function normalizeEz2Cell(raw: string | undefined): string | null {
  if (!raw) return null;
  const clean = raw.trim();
  if (!clean || clean === '-' || /stand\s*by|pending|n\/a/i.test(clean)) return null;
  const m = clean.match(/(\d{1,2})\s*[-–]\s*(\d{1,2})/);
  if (!m) return null;
  const n1 = Number(m[1]);
  const n2 = Number(m[2]);
  if (!Number.isFinite(n1) || !Number.isFinite(n2) || n1 < 1 || n1 > 31 || n2 < 1 || n2 > 31) {
    return null;
  }
  return `${String(n1).padStart(2, '0')}-${String(n2).padStart(2, '0')}`;
}

function parseHistoryTable(
  html: string,
  normalizer: (val: string | undefined) => string | null,
  limit: number
): Array<{ date: string; isoDate: string; draw2pm: string | null; draw5pm: string | null; draw9pm: string | null }> {
  const rows = extractTableRows(html);
  const results: Array<{
    date: string;
    isoDate: string;
    draw2pm: string | null;
    draw5pm: string | null;
    draw9pm: string | null;
  }> = [];
  const seenDates = new Set<string>();

  for (const cells of rows) {
    if (cells.length < 4) continue;
    const parsedDate = parseDateToIsoAndDisplay(cells[0]);
    if (!parsedDate) continue;
    if (seenDates.has(parsedDate.isoDate)) continue;
    seenDates.add(parsedDate.isoDate);
    results.push({
      date: parsedDate.displayDate,
      isoDate: parsedDate.isoDate,
      draw2pm: normalizer(cells[1]),
      draw5pm: normalizer(cells[2]),
      draw9pm: normalizer(cells[3]),
    });
    if (results.length >= limit) break;
  }
  return results;
}

const MAJOR_GAME_MATCHERS: Array<{ pattern: RegExp; game: string; shortCode: string; expectedBalls: number }> = [
  { pattern: /6\s*\/\s*58|ultra\s*lotto/i, game: '6/58 Ultra Lotto', shortCode: '6/58', expectedBalls: 6 },
  { pattern: /6\s*\/\s*55|grand\s*lotto/i, game: '6/55 Grand Lotto', shortCode: '6/55', expectedBalls: 6 },
  { pattern: /6\s*\/\s*49|super\s*lotto/i, game: '6/49 Super Lotto', shortCode: '6/49', expectedBalls: 6 },
  { pattern: /6\s*\/\s*45|mega\s*lotto/i, game: '6/45 Mega Lotto', shortCode: '6/45', expectedBalls: 6 },
  { pattern: /6\s*\/\s*42|\blotto\s*6\/42\b/i, game: '6/42 Lotto', shortCode: '6/42', expectedBalls: 6 },
  { pattern: /\b6d\s*lotto\b/i, game: '6D Lotto', shortCode: '6D', expectedBalls: 6 },
  { pattern: /\b4d\s*lotto\b/i, game: '4D Lotto', shortCode: '4D', expectedBalls: 4 },
];

function parseMajorLottoFromHtml(html: string): MajorLottoDrawResult[] {
  const rows = extractTableRows(html);
  const items: MajorLottoDrawResult[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.length < 2) continue;
    const matchedGame = MAJOR_GAME_MATCHERS.find((m) => m.pattern.test(row[0]));
    if (!matchedGame) continue;

    const parsedDate = parseDateToIsoAndDisplay(row[1]);
    if (!parsedDate) continue;

    let combination = '';
    let jackpot = '';
    let winners = '0';

    for (let j = i + 1; j < Math.min(rows.length, i + 8); j++) {
      const sub = rows[j];
      if (sub.length < 2) continue;
      // Stop if we hit the next game header
      if (
        MAJOR_GAME_MATCHERS.some((m) => m.pattern.test(sub[0])) ||
        /^(3d|2d)\s*lotto|stl\s/i.test(sub[0]) ||
        /prize amount/i.test(sub[0])
      ) {
        break;
      }
      const label = sub[0].toLowerCase();
      const val = sub[1].trim();
      if (/winning combination|^9:00\s*pm$/i.test(label)) {
        combination = val;
      } else if (/jackpot prize|first prize/i.test(label)) {
        jackpot = val.startsWith('₱') || !val ? val : `₱${val}`;
      } else if (/jackpot winner|number of winner/i.test(label)) {
        winners = val === '*' ? '—' : val;
      }
    }

    const isPending = !combination || /stand\s*by|pending|\*/i.test(combination);
    const numbers = isPending
      ? []
      : (combination.match(/\d{1,2}/g) || []).slice(0, matchedGame.expectedBalls);
    const cleanCombo = isPending
      ? 'Stand by (9:00 PM)'
      : numbers.join('-');

    const dedupeKey = `${matchedGame.shortCode}|${parsedDate.isoDate}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    items.push({
      game: matchedGame.game,
      shortCode: matchedGame.shortCode,
      drawDate: parsedDate.displayDate,
      combination: cleanCombo,
      numbers,
      jackpot: jackpot || '—',
      winners: winners || '0',
      pending: isPending,
    });
  }

  return items;
}

function getLastNPhtDateEntries(days: number): Array<{ isoDate: string; displayDate: string; slug: string }> {
  const PHT_OFFSET_MS = 8 * 60 * 60 * 1000;
  const nowPht = new Date(Date.now() + PHT_OFFSET_MS);
  const y = nowPht.getUTCFullYear();
  const m = nowPht.getUTCMonth();
  const d = nowPht.getUTCDate();

  const out: Array<{ isoDate: string; displayDate: string; slug: string }> = [];
  for (let offset = 0; offset < days; offset++) {
    const dt = new Date(Date.UTC(y, m, d - offset));
    const yy = dt.getUTCFullYear();
    const mm = dt.getUTCMonth();
    const dd = dt.getUTCDate();
    const isoDate = `${yy}-${String(mm + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    const displayDate = `${MONTH_SHORT[mm]} ${dd}, ${yy}`;
    const slug = `pcso-lotto-result-${MONTH_NAMES_LOWER[mm]}-${dd}-${yy}`;
    out.push({ isoDate, displayDate, slug });
  }
  return out;
}

async function fetchWpPostsBySlugs(slugs: string[]): Promise<WpPostSummary[]> {
  if (slugs.length === 0) return [];
  const url = `${UPSTREAM_BASE}?slug=${encodeURIComponent(slugs.join(','))}&per_page=${Math.min(20, slugs.length)}&_fields=slug,date,modified,title,content`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`PCSO upstream returned HTTP ${res.status}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? (data as WpPostSummary[]) : [];
  } finally {
    clearTimeout(timer);
  }
}

function formatPhtTimestamp(iso?: string): string {
  const dt = iso ? new Date(iso) : new Date();
  if (Number.isNaN(dt.getTime())) return 'Live PCSO';
  return dt.toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  });
}

async function fetchFreshPcsoSnapshot(): Promise<PcsoLiveSnapshot> {
  const phtDays = getLastNPhtDateEntries(6);
  const summarySlugs = [
    'swertres-results-today-history-and-summary',
    'ez2-result-today-lotto-history-and-summary',
    'lotto-result-today-pcso-daily-draw-summary',
  ];
  const dailySlugs = phtDays.map((d) => d.slug);

  const [summaryRes, dailyRes] = await Promise.allSettled([
    fetchWpPostsBySlugs(summarySlugs),
    fetchWpPostsBySlugs(dailySlugs),
  ]);

  const summaryPosts = summaryRes.status === 'fulfilled' ? summaryRes.value : [];
  const dailyPosts = dailyRes.status === 'fulfilled' ? dailyRes.value : [];

  const swertresPost = summaryPosts.find((p) => p.slug === 'swertres-results-today-history-and-summary');
  const ez2Post = summaryPosts.find((p) => p.slug === 'ez2-result-today-lotto-history-and-summary');
  const todaySummaryPost = summaryPosts.find((p) => p.slug === 'lotto-result-today-pcso-daily-draw-summary');

  const swertresHistory = swertresPost?.content?.rendered
    ? parseHistoryTable(swertresPost.content.rendered, normalizeSwertresCell, 6)
    : [];
  const ez2History = ez2Post?.content?.rendered
    ? parseHistoryTable(ez2Post.content.rendered, normalizeEz2Cell, 6)
    : [];
  const majorLottoLatest = todaySummaryPost?.content?.rendered
    ? parseMajorLottoFromHtml(todaySummaryPost.content.rendered)
    : [];

  // Map daily major lotto results by isoDate from each day's dedicated post
  const majorByIsoDate = new Map<string, MajorLottoDrawResult[]>();
  for (const post of dailyPosts) {
    if (!post.content?.rendered) continue;
    const parsedGames = parseMajorLottoFromHtml(post.content.rendered);
    for (const item of parsedGames) {
      const parsedDt = parseDateToIsoAndDisplay(item.drawDate);
      if (!parsedDt) continue;
      const list = majorByIsoDate.get(parsedDt.isoDate) || [];
      if (!list.some((g) => g.shortCode === item.shortCode)) {
        list.push(item);
      }
      majorByIsoDate.set(parsedDt.isoDate, list);
    }
  }
  // Also merge any majorLottoLatest entries into majorByIsoDate so no game is missed
  for (const item of majorLottoLatest) {
    const parsedDt = parseDateToIsoAndDisplay(item.drawDate);
    if (!parsedDt) continue;
    const list = majorByIsoDate.get(parsedDt.isoDate) || [];
    if (!list.some((g) => g.shortCode === item.shortCode)) {
      list.push(item);
    }
    majorByIsoDate.set(parsedDt.isoDate, list);
  }

  // Determine the latest live 3D Swertres result (most recent completed draw: 9PM -> 5PM -> 2PM)
  let swertresLatestDrawTime = '5:00 PM';
  let swertresLatestCombo = '';
  let swertresLatestDate = phtDays[0].displayDate;
  for (const day of swertresHistory) {
    if (day.draw9pm) {
      swertresLatestDrawTime = '9:00 PM';
      swertresLatestCombo = day.draw9pm;
      swertresLatestDate = day.date;
      break;
    }
    if (day.draw5pm) {
      swertresLatestDrawTime = '5:00 PM';
      swertresLatestCombo = day.draw5pm;
      swertresLatestDate = day.date;
      break;
    }
    if (day.draw2pm) {
      swertresLatestDrawTime = '2:00 PM';
      swertresLatestCombo = day.draw2pm;
      swertresLatestDate = day.date;
      break;
    }
  }

  if (!swertresLatestCombo) {
    throw new Error('Live PCSO 3D Swertres feed returned no parseable draws');
  }

  const swDigitsRaw = swertresLatestCombo.split('-').map((n) => Number(n));
  const swDigits: [number, number, number] = [
    Number.isFinite(swDigitsRaw[0]) ? swDigitsRaw[0] : 0,
    Number.isFinite(swDigitsRaw[1]) ? swDigitsRaw[1] : 0,
    Number.isFinite(swDigitsRaw[2]) ? swDigitsRaw[2] : 0,
  ];

  // Determine the latest live 2D Lotto (EZ2) result
  let ez2LatestDrawTime = '5:00 PM';
  let ez2LatestCombo = '00-00';
  let ez2LatestDate = phtDays[0].displayDate;
  for (const day of ez2History) {
    if (day.draw9pm) {
      ez2LatestDrawTime = '9:00 PM';
      ez2LatestCombo = day.draw9pm;
      ez2LatestDate = day.date;
      break;
    }
    if (day.draw5pm) {
      ez2LatestDrawTime = '5:00 PM';
      ez2LatestCombo = day.draw5pm;
      ez2LatestDate = day.date;
      break;
    }
    if (day.draw2pm) {
      ez2LatestDrawTime = '2:00 PM';
      ez2LatestCombo = day.draw2pm;
      ez2LatestDate = day.date;
      break;
    }
  }
  const ezParts = ez2LatestCombo.split('-');
  const ezNumbers: [string, string] = [ezParts[0] || '00', ezParts[1] || '00'];

  // Build unified Last 5 Days combined list with exact dates attached
  const swertresLast5Days = swertresHistory.slice(0, 5);
  const ez2Last5Days = ez2History.slice(0, 5);

  const swMap = new Map(swertresHistory.map((d) => [d.isoDate, d]));
  const ezMap = new Map(ez2History.map((d) => [d.isoDate, d]));

  // Use the top 5 dates present in the live Swertres/EZ2 feed (always accurate to PCSO calendar!)
  const orderedDates = (swertresLast5Days.length >= 5
    ? swertresLast5Days.map((d) => ({ isoDate: d.isoDate, displayDate: d.date }))
    : phtDays.slice(0, 5).map((d) => ({ isoDate: d.isoDate, displayDate: d.displayDate }))
  ).slice(0, 5);

  const last5DaysCombined: PcsoDailyBundle[] = orderedDates.map(({ isoDate, displayDate }) => {
    const sw = swMap.get(isoDate);
    const ez = ezMap.get(isoDate);
    return {
      date: displayDate,
      isoDate,
      swertres: {
        draw2pm: sw?.draw2pm ?? null,
        draw5pm: sw?.draw5pm ?? null,
        draw9pm: sw?.draw9pm ?? null,
      },
      ez2: {
        draw2pm: ez?.draw2pm ?? null,
        draw5pm: ez?.draw5pm ?? null,
        draw9pm: ez?.draw9pm ?? null,
      },
      majorLotto: majorByIsoDate.get(isoDate) || [],
    };
  });

  const nowIso = new Date().toISOString();
  const publishedIso = swertresPost?.modified ? new Date(swertresPost.modified + '+08:00').toISOString() : nowIso;
  const publishedAt = formatPhtTimestamp(publishedIso);

  return {
    fetchedAt: nowIso,
    source: 'PCSO Philippines Live Draw Feed',
    swertresLatest: {
      drawTime: swertresLatestDrawTime,
      digits: swDigits,
      combination: swertresLatestCombo,
      drawDate: swertresLatestDate,
      publishedAt,
      publishedIso,
      isLive: true,
    },
    ez2Latest: {
      drawTime: ez2LatestDrawTime,
      numbers: ezNumbers,
      combination: ez2LatestCombo,
      drawDate: ez2LatestDate,
      publishedAt: formatPhtTimestamp(
        ez2Post?.modified ? new Date(ez2Post.modified + '+08:00').toISOString() : nowIso
      ),
    },
    majorLottoLatest,
    swertresLast5Days,
    ez2Last5Days,
    last5DaysCombined,
  };
}

export async function getLivePcsoResults(forceRefresh = false): Promise<PcsoLiveSnapshot> {
  const now = Date.now();
  if (cachedSnapshot) {
    const age = now - cachedAtMs;
    if (!forceRefresh && age < CACHE_TTL_MS) {
      return cachedSnapshot;
    }
    if (forceRefresh && age < FORCE_REFRESH_COOLDOWN_MS) {
      return cachedSnapshot;
    }
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = fetchFreshPcsoSnapshot()
    .then((snap) => {
      cachedSnapshot = snap;
      cachedAtMs = Date.now();
      return snap;
    })
    .catch((err) => {
      if (cachedSnapshot) {
        return cachedSnapshot;
      }
      throw err;
    })
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}
