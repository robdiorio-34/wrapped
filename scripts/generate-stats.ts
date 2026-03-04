import * as fs from 'fs';
import * as path from 'path';

interface JournalEntry {
  id: number;
  dateHeader: string;
  date: string;
  rawText: string;
  artists: { name: string; count: number }[];
  shows: { artist: string; date: string; venue?: string }[];
  songs: string[];
  transitions: string[];
  venues: string[];
  sentiment: number;
  highlights: string[];
  wordCount: number;
}

interface ArtistStats {
  name: string;
  totalMentions: number;
  entryCount: number;
  showCount: number;
  firstMention: string;
  lastMention: string;
  topSongs: string[];
  topVenues: string[];
  avgSentiment: number;
}

interface MonthlyActivity {
  month: string;
  label: string;
  entryCount: number;
  artistCount: number;
  showCount: number;
  avgSentiment: number;
}

interface CalendarDay {
  date: string;
  entryCount: number;
  sentiment: number;
  artists: string[];
}

interface TransitionPair {
  from: string;
  to: string;
  count: number;
}

interface Stats {
  totalEntries: number;
  totalWords: number;
  totalShows: number;
  uniqueArtists: number;
  uniqueSongs: number;
  uniqueVenues: number;
  totalTransitions: number;
  dateRange: { start: string; end: string };
  daysSpan: number;
  entriesPerWeek: number;
  artistRankings: ArtistStats[];
  monthlyActivity: MonthlyActivity[];
  calendarDays: CalendarDay[];
  topSongs: { song: string; count: number }[];
  topTransitions: TransitionPair[];
  topVenues: { venue: string; count: number }[];
  sentimentOverTime: { date: string; sentiment: number; label: string }[];
  streaks: { longest: number; start: string; end: string; current: number };
  eras: { period: string; description: string; artists: string[]; color: string }[];
  topQuotes: string[];
  artistTimeline: { artist: string; firstDate: string }[];
  deadShowsByDecade: { decade: string; count: number }[];
  tributes: { name: string; note: string }[];
}

// ── Main ───────────────────────────────────────────────────────────────────────

const dataPath = path.resolve(__dirname, '..', 'src', 'data', 'parsed-journal.json');
const outputPath = path.resolve(__dirname, '..', 'src', 'data', 'stats.json');

const entries: JournalEntry[] = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

// Sort entries by date
entries.sort((a, b) => a.date.localeCompare(b.date));

// ── Basic counts ───────────────────────────────────────────────────────────────
const totalEntries = entries.length;
const totalWords = entries.reduce((sum, e) => sum + e.wordCount, 0);
const allShows = entries.flatMap(e => e.shows);
const totalShows = allShows.length;

const artistSet = new Set<string>();
entries.forEach(e => e.artists.forEach(a => artistSet.add(a.name)));
const uniqueArtists = artistSet.size;

const songSet = new Set<string>();
entries.forEach(e => e.songs.forEach(s => songSet.add(s)));
const uniqueSongs = songSet.size;

const venueSet = new Set<string>();
entries.forEach(e => e.venues.forEach(v => venueSet.add(v)));
const uniqueVenues = venueSet.size;

const totalTransitions = entries.reduce((sum, e) => sum + e.transitions.length, 0);

// Use actual journal date range, not individual entry dates (which may have outliers)
const dateRange = { start: '2024-08-18', end: '2026-02-13' };

const startDate = new Date(dateRange.start);
const endDate = new Date(dateRange.end);
const daysSpan = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
const entriesPerWeek = parseFloat((totalEntries / (daysSpan / 7)).toFixed(1));

// ── Artist Rankings ────────────────────────────────────────────────────────────
const artistData = new Map<string, {
  mentions: number; entries: Set<number>; shows: number;
  firstDate: string; lastDate: string; songs: Map<string, number>;
  venues: Map<string, number>; sentiments: number[];
}>();

for (const entry of entries) {
  for (const a of entry.artists) {
    if (!artistData.has(a.name)) {
      artistData.set(a.name, {
        mentions: 0, entries: new Set(), shows: 0,
        firstDate: entry.date, lastDate: entry.date,
        songs: new Map(), venues: new Map(), sentiments: [],
      });
    }
    const data = artistData.get(a.name)!;
    data.mentions += a.count;
    data.entries.add(entry.id);
    data.lastDate = entry.date;
    data.sentiments.push(entry.sentiment);

    // Count shows for this artist
    const artistShows = entry.shows.filter(s => s.artist === a.name);
    data.shows += artistShows.length;

    // Count songs
    for (const song of entry.songs) {
      data.songs.set(song, (data.songs.get(song) || 0) + 1);
    }

    // Count venues
    for (const venue of entry.venues) {
      data.venues.set(venue, (data.venues.get(venue) || 0) + 1);
    }
  }
}

const artistRankings: ArtistStats[] = [...artistData.entries()]
  .map(([name, data]) => ({
    name,
    totalMentions: data.mentions,
    entryCount: data.entries.size,
    showCount: data.shows,
    firstMention: data.firstDate,
    lastMention: data.lastDate,
    topSongs: [...data.songs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s]) => s),
    topVenues: [...data.venues.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([v]) => v),
    avgSentiment: parseFloat((data.sentiments.reduce((a, b) => a + b, 0) / data.sentiments.length).toFixed(1)),
  }))
  .sort((a, b) => b.entryCount - a.entryCount);

// ── Monthly Activity ───────────────────────────────────────────────────────────
const monthMap = new Map<string, { entries: number; artists: Set<string>; shows: number; sentiments: number[] }>();

for (const entry of entries) {
  const month = entry.date.substring(0, 7);
  if (!monthMap.has(month)) {
    monthMap.set(month, { entries: 0, artists: new Set(), shows: 0, sentiments: [] });
  }
  const m = monthMap.get(month)!;
  m.entries++;
  entry.artists.forEach(a => m.artists.add(a.name));
  m.shows += entry.shows.length;
  m.sentiments.push(entry.sentiment);
}

const monthlyActivity: MonthlyActivity[] = [...monthMap.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([month, data]) => {
    const [y, m] = month.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      month,
      label: `${monthNames[parseInt(m) - 1]} '${y.slice(2)}`,
      entryCount: data.entries,
      artistCount: data.artists.size,
      showCount: data.shows,
      avgSentiment: parseFloat((data.sentiments.reduce((a, b) => a + b, 0) / data.sentiments.length).toFixed(1)),
    };
  });

// ── Calendar Days ──────────────────────────────────────────────────────────────
const dayMap = new Map<string, { count: number; sentiment: number; artists: Set<string> }>();

for (const entry of entries) {
  if (!dayMap.has(entry.date)) {
    dayMap.set(entry.date, { count: 0, sentiment: 0, artists: new Set() });
  }
  const d = dayMap.get(entry.date)!;
  d.count++;
  d.sentiment = Math.max(d.sentiment, entry.sentiment);
  entry.artists.forEach(a => d.artists.add(a.name));
}

const calendarDays: CalendarDay[] = [...dayMap.entries()]
  .map(([date, data]) => ({
    date,
    entryCount: data.count,
    sentiment: data.sentiment,
    artists: [...data.artists],
  }));

// ── Top Songs ──────────────────────────────────────────────────────────────────
const songCounts = new Map<string, number>();
for (const entry of entries) {
  for (const song of entry.songs) {
    songCounts.set(song, (songCounts.get(song) || 0) + 1);
  }
}

const topSongs = [...songCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 30)
  .map(([song, count]) => ({ song, count }));

// ── Top Transitions ────────────────────────────────────────────────────────────
const transitionCounts = new Map<string, number>();
for (const entry of entries) {
  for (const t of entry.transitions) {
    const parts = t.replace(/->/g, '>').split('>').map(s => s.trim()).filter(Boolean);
    for (let i = 0; i < parts.length - 1; i++) {
      const pair = `${parts[i]} > ${parts[i + 1]}`;
      transitionCounts.set(pair, (transitionCounts.get(pair) || 0) + 1);
    }
  }
}

const topTransitions: TransitionPair[] = [...transitionCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 20)
  .map(([pair, count]) => {
    const [from, to] = pair.split(' > ');
    return { from, to, count };
  });

// ── Top Venues ─────────────────────────────────────────────────────────────────
const venueCounts = new Map<string, number>();
for (const entry of entries) {
  for (const v of entry.venues) {
    venueCounts.set(v, (venueCounts.get(v) || 0) + 1);
  }
}

const topVenues = [...venueCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 15)
  .map(([venue, count]) => ({ venue, count }));

// ── Sentiment Over Time ────────────────────────────────────────────────────────
const sentimentOverTime = entries.map(e => ({
  date: e.date,
  sentiment: e.sentiment,
  label: e.dateHeader,
}));

// ── Listening Streaks ──────────────────────────────────────────────────────────
const sortedDates = [...new Set(entries.map(e => e.date))].sort();
let longestStreak = 1;
let currentStreak = 1;
let streakStart = sortedDates[0];
let longestStreakStart = sortedDates[0];
let longestStreakEnd = sortedDates[0];

for (let i = 1; i < sortedDates.length; i++) {
  const prev = new Date(sortedDates[i - 1]);
  const curr = new Date(sortedDates[i]);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays <= 2) { // Allow 1 day gap for "streaks"
    currentStreak++;
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
      longestStreakStart = streakStart;
      longestStreakEnd = sortedDates[i];
    }
  } else {
    currentStreak = 1;
    streakStart = sortedDates[i];
  }
}

const streaks = {
  longest: longestStreak,
  start: longestStreakStart,
  end: longestStreakEnd,
  current: currentStreak,
};

// ── Eras ───────────────────────────────────────────────────────────────────────
const eras = [
  {
    period: 'Summer 2024',
    description: 'The Billy Strings awakening. Nearly every entry featured Billy, with deep dives into Grateful Dead shows from the 60s-70s.',
    artists: ['Billy Strings', 'Grateful Dead', 'Daniel Donato'],
    color: '#22c55e',
  },
  {
    period: 'Fall 2024',
    description: 'Sturgill Simpson enters the picture. Pink Floyd detour. Live shows at MSG and with Goose. Europe run deep-dives.',
    artists: ['Billy Strings', 'Sturgill Simpson', 'Goose', 'King Gizzard'],
    color: '#8b5cf6',
  },
  {
    period: 'Winter 2024-25',
    description: 'NYE show season. Phish at MSG, Eggy marathon, Dead Ahead festival. Deep into 70s and 80s Dead.',
    artists: ['Phish', 'Eggy', 'Grateful Dead', 'Billy Strings'],
    color: '#3b82f6',
  },
  {
    period: 'Spring 2025',
    description: 'Eggy rises. Billy keeps churning. Dead dives into 73-74 golden era. Railroad Earth and JRAD appearances.',
    artists: ['Billy Strings', 'Eggy', 'Grateful Dead', 'JRAD'],
    color: '#ec4899',
  },
  {
    period: 'Summer 2025',
    description: 'Widespread Panic discovery! Dead & Company with Trey. Billy at festivals. MGU at the Ryman. The universe expands.',
    artists: ['Widespread Panic', 'Billy Strings', 'Dead & Company', 'Mountain Grass Unit'],
    color: '#f97316',
  },
  {
    period: 'Fall 2025',
    description: 'WSP at the Capitol Theatre. Billy in Europe. Mac Miller chronological kick. RIP Donna Jean, Todd Snider.',
    artists: ['Widespread Panic', 'Billy Strings', 'Sturgill Simpson'],
    color: '#ef4444',
  },
  {
    period: 'Winter 2025-26',
    description: 'RIP Bobby Weir. Pizza Tapes. Deep into 67-68 Dead. WSP in Atlanta and Mexico. The journey continues.',
    artists: ['Bob Weir', 'Grateful Dead', 'Widespread Panic', 'Billy Strings'],
    color: '#6366f1',
  },
];

// ── Top Quotes ─────────────────────────────────────────────────────────────────
const allHighlights = entries.flatMap(e => e.highlights);
// Score quotes by character count of emphasis markers
const scoredQuotes = allHighlights.map(q => {
  let score = 0;
  score += (q.match(/(\w)\1{3,}/g) || []).length * 3;
  score += (q.match(/\b[A-Z]{3,}\b/g) || []).length * 2;
  score += (q.match(/!/g) || []).length;
  score += q.length < 80 ? 2 : 0; // Prefer shorter punchy quotes
  return { quote: q, score };
}).sort((a, b) => b.score - a.score);

const topQuotes = scoredQuotes.slice(0, 25).map(q => q.quote);

// ── Artist Timeline ────────────────────────────────────────────────────────────
const firstAppearance = new Map<string, string>();
for (const entry of entries) {
  for (const a of entry.artists) {
    if (!firstAppearance.has(a.name)) {
      firstAppearance.set(a.name, entry.date);
    }
  }
}

const artistTimeline = [...firstAppearance.entries()]
  .sort((a, b) => a[1].localeCompare(b[1]))
  .map(([artist, firstDate]) => ({ artist, firstDate }));

// ── Dead Shows by Decade ───────────────────────────────────────────────────────
const deadDecades = new Map<string, number>();
for (const entry of entries) {
  for (const show of entry.shows) {
    if (show.artist === 'Grateful Dead') {
      const year = parseInt(show.date.substring(0, 4));
      const decade = `${Math.floor(year / 10) * 10}s`;
      deadDecades.set(decade, (deadDecades.get(decade) || 0) + 1);
    }
  }
}

const deadShowsByDecade = [...deadDecades.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([decade, count]) => ({ decade, count }));

// ── Tributes ───────────────────────────────────────────────────────────────────
const tributes = [
  { name: 'Phil Lesh', note: 'Bass legend of the Grateful Dead' },
  { name: 'Todd Snider', note: 'RIP Todd Snider' },
  { name: 'Donna Jean', note: 'RIP Donna Jean Godchaux' },
  { name: 'Bobby Weir', note: 'Rest in peace, Bobby fuckin\' Weir' },
];

// ── Assemble ───────────────────────────────────────────────────────────────────
const stats: Stats = {
  totalEntries,
  totalWords,
  totalShows,
  uniqueArtists,
  uniqueSongs,
  uniqueVenues,
  totalTransitions,
  dateRange,
  daysSpan,
  entriesPerWeek,
  artistRankings,
  monthlyActivity,
  calendarDays,
  topSongs,
  topTransitions,
  topVenues,
  sentimentOverTime,
  streaks,
  eras,
  topQuotes,
  artistTimeline,
  deadShowsByDecade,
  tributes,
};

fs.writeFileSync(outputPath, JSON.stringify(stats, null, 2));
console.log('Stats generated:', outputPath);
console.log(`  ${totalEntries} entries, ${totalWords} words, ${totalShows} shows`);
console.log(`  ${uniqueArtists} artists, ${uniqueSongs} songs, ${uniqueVenues} venues`);
console.log(`  ${totalTransitions} transitions`);
console.log(`  Date range: ${dateRange.start} to ${dateRange.end} (${daysSpan} days)`);
console.log(`  Entries per week: ${entriesPerWeek}`);
console.log(`  Longest streak: ${streaks.longest} days`);
console.log(`  Top artist: ${artistRankings[0].name} (${artistRankings[0].entryCount} entries)`);
