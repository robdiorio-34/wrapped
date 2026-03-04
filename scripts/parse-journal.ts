import * as fs from 'fs';
import * as path from 'path';

// ── Types ──────────────────────────────────────────────────────────────────────
interface JournalEntry {
  id: number;
  dateHeader: string;
  date: string; // ISO date string
  rawText: string;
  artists: ArtistMention[];
  shows: ShowMention[];
  songs: string[];
  transitions: string[];
  venues: string[];
  sentiment: number;
  highlights: string[];
  wordCount: number;
}

interface ArtistMention {
  name: string;
  count: number;
}

interface ShowMention {
  artist: string;
  date: string;
  venue?: string;
}

// ── Artist aliases ─────────────────────────────────────────────────────────────
const ARTIST_PATTERNS: [RegExp, string][] = [
  [/\bBilly Strings?\b/i, 'Billy Strings'],
  [/\bBilly\b(?!\s+(?:graham|joel|the kid))/i, 'Billy Strings'],
  [/\bbilleh\b/i, 'Billy Strings'],
  [/\bBMFS\b/, 'Billy Strings'],
  [/\bGrateful Dead\b/i, 'Grateful Dead'],
  [/\bDead\b(?!\s+(?:ahead|and|&))/i, 'Grateful Dead'],
  [/\bDead and co\b/i, 'Dead & Company'],
  [/\bDead & Company\b/i, 'Dead & Company'],
  [/\bDead Ahead\b/i, 'Dead Ahead'],
  [/\bGoose\b(?!mas)/i, 'Goose'],
  [/\bGoosemas\b/i, 'Goose'],
  [/\bDaniel Donato\b/i, 'Daniel Donato'],
  [/\bDonato\b/i, 'Daniel Donato'],
  [/\bSturgill Simpson\b/i, 'Sturgill Simpson'],
  [/\bSturgill\b/i, 'Sturgill Simpson'],
  [/\bJohnny [Bb]lue [Ss]kies\b/i, 'Sturgill Simpson'],
  [/\bMountain [Gg]rass [Uu]nit\b/i, 'Mountain Grass Unit'],
  [/\bMGU\b/, 'Mountain Grass Unit'],
  [/\bWidespread Panic\b/i, 'Widespread Panic'],
  [/\bWSP\b/, 'Widespread Panic'],
  [/\bEggy\b/i, 'Eggy'],
  [/\bLeftover Salmon\b/i, 'Leftover Salmon'],
  [/\bKing Gizz\b/i, 'King Gizzard'],
  [/\bKing Gizzard\b/i, 'King Gizzard'],
  [/\bgizz\b/i, 'King Gizzard'],
  [/\bJRAD\b/, 'JRAD'],
  [/\bBob [Ww]eir\b/i, 'Bob Weir'],
  [/\bBobby [Ww]eir\b/i, 'Bob Weir'],
  [/\bBobby\b(?!\s+(?:McGee|Oakley))/i, 'Bob Weir'],
  [/\bwolf bros\b/i, 'Bob Weir'],
  [/\bPhish\b/i, 'Phish'],
  [/\bABB\b/, 'Allman Brothers Band'],
  [/\bAllman Brothers\b/i, 'Allman Brothers Band'],
  [/\b[Tt]edeschi [Tt]rucks\b/i, 'Tedeschi Trucks Band'],
  [/\bJGB\b/, 'JGB'],
  [/\bPhil Lesh\b/i, 'Phil Lesh'],
  [/\bRailroad Earth\b/i, 'Railroad Earth'],
  [/\bARU\b/, 'Aquarium Rescue Unit'],
  [/\bYonder Mountain\b/i, 'Yonder Mountain String Band'],
  [/\bLittle [Ff]eat\b/i, 'Little Feat'],
  [/\bPink Floyd\b/i, 'Pink Floyd'],
  [/\bThe Band\b(?!'s)/i, 'The Band'],
  [/\bPavement\b/i, 'Pavement'],
  [/\bJoy Division\b/i, 'Joy Division'],
  [/\bThe Doors\b/i, 'The Doors'],
  [/\bBlack Sabbath\b/i, 'Black Sabbath'],
  [/\bJoe Cocker\b/i, 'Joe Cocker'],
  [/\bOld and in the [Ww]ay\b/i, 'Old and in the Way'],
  [/\bJarrod Walker\b/i, 'Jarrod Walker'],
  [/\bPunch Brothers\b/i, 'Punch Brothers'],
  [/\bGrahame Lesh\b/i, 'Grahame Lesh'],
  [/\bKitchen [Dd]wellers\b/i, 'Kitchen Dwellers'],
  [/\bNefesh Mountain\b/i, 'Nefesh Mountain'],
  [/\bSpafford\b/i, 'Spafford'],
  [/\bMac Miller\b/i, 'Mac Miller'],
  [/\bRattlesnake Milk\b/i, 'Rattlesnake Milk'],
  [/\bRailroad Earth\b/i, 'Railroad Earth'],
  [/\bBlue Mountain\b/i, 'Blue Mountain'],
  [/\bMagoo\b/i, 'Magoo'],
  [/\bBela Fleck\b/i, 'Bela Fleck'],
  [/\bCory Henry\b/i, 'Cory Henry'],
];

// ── Known venues ───────────────────────────────────────────────────────────────
const VENUE_PATTERNS: [RegExp, string][] = [
  [/\bMSG\b/, 'Madison Square Garden'],
  [/\bMadison Square Garden\b/i, 'Madison Square Garden'],
  [/\bRed Rocks\b/i, 'Red Rocks Amphitheatre'],
  [/\bRyman\b/i, 'Ryman Auditorium'],
  [/\b[Tt]he [Gg]orge\b/i, 'The Gorge Amphitheatre'],
  [/\bGreek Theatr?e\b/i, 'Greek Theatre'],
  [/\bWinterland\b/i, 'Winterland'],
  [/\bCapitol Theatr?e\b/i, 'Capitol Theatre'],
  [/\bHampton [Cc]oliseum\b/i, 'Hampton Coliseum'],
  [/\bFenway\b/i, 'Fenway Park'],
  [/\bBarclays\b/i, 'Barclays Center'],
  [/\bFillmore East\b/i, 'Fillmore East'],
  [/\bFillmore\b/i, 'Fillmore'],
  [/\bSphere\b/i, 'Sphere'],
  [/\bRadio [Cc]ity\b/i, 'Radio City Music Hall'],
  [/\b[Tt]he [Aa]nthem\b/i, 'The Anthem'],
  [/\bMission [Bb]allroom\b/i, 'Mission Ballroom'],
  [/\bRoyal Albert Hall\b/i, 'Royal Albert Hall'],
  [/\bFelt Forum\b/i, 'Felt Forum'],
  [/\bHigh Noon\b/i, 'High Noon Saloon'],
  [/\bForest [Hh]ills\b/i, 'Forest Hills Stadium'],
  [/\bGolden Gate Park\b/i, 'Golden Gate Park'],
  [/\bSPAC\b/, 'SPAC'],
  [/\blevon's barn\b/i, "Levon Helm's Barn"],
  [/\bO'Keefe Center\b/i, "O'Keefe Center"],
  [/\bRoosevelt [Ss]tadium\b/i, 'Roosevelt Stadium'],
  [/\bSkinny Dennis\b/i, 'Skinny Dennis'],
  [/\bMann\b(?!\s)/, 'Mann Center'],
];

// ── Helpers ────────────────────────────────────────────────────────────────────

function parseHeaderDate(header: string): string {
  // Try to parse various date formats into ISO dates
  // Formats: (8/18/24), (11/5/2024), 2/21/25, (1/5/25) and (1/6/25)
  const cleaned = header.replace(/[()]/g, '').trim();

  // Handle combined dates like "1/5/25 and 1/6/25" — take the first
  const parts = cleaned.split(/\s+and\s+/i);
  const dateStr = parts[0].trim();

  // Handle date ranges like "8/30-31 / 9/1" or "9/1-9/2" — take first date
  const rangeParts = dateStr.split(/[-\/]/);

  // Standard M/D/YY or M/D/YYYY
  const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (match) {
    let [, month, day, year] = match;
    if (year.length === 2) {
      year = parseInt(year) >= 50 ? `19${year}` : `20${year}`;
    }
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // Just month/day with no year (shouldn't happen but fallback)
  return '';
}

function parseShowDate(text: string): string | null {
  // Try to match show dates in text: M/D/YY, M/D/YYYY, M/DD/YY etc.
  const match = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (match) {
    let [, month, day, year] = match;
    if (year.length === 2) {
      year = parseInt(year) >= 50 ? `19${year}` : `20${year}`;
    }
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // Also try M-D-YY format
  const match2 = text.match(/(\d{1,2})-(\d{1,2})-(\d{2,4})/);
  if (match2) {
    let [, month, day, year] = match2;
    if (year.length === 2) {
      year = parseInt(year) >= 50 ? `19${year}` : `20${year}`;
    }
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  // M.D.YY format (like 10.10.24)
  const match3 = text.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
  if (match3) {
    let [, month, day, year] = match3;
    if (year.length === 2) {
      year = parseInt(year) >= 50 ? `19${year}` : `20${year}`;
    }
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  return null;
}

function detectArtists(text: string): ArtistMention[] {
  const counts = new Map<string, number>();

  for (const [pattern, name] of ARTIST_PATTERNS) {
    const matches = text.match(new RegExp(pattern, 'gi'));
    if (matches) {
      counts.set(name, (counts.get(name) || 0) + matches.length);
    }
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function extractShows(text: string, artists: ArtistMention[]): ShowMention[] {
  const shows: ShowMention[] = [];
  const lines = text.split('\n');

  for (const line of lines) {
    const dateMatch = line.match(/(\d{1,2})[\/\.\-](\d{1,2})[\/\.\-](\d{2,4})/);
    if (!dateMatch) continue;

    let [, month, day, year] = dateMatch;
    if (year.length === 2) {
      year = parseInt(year) >= 50 ? `19${year}` : `20${year}`;
    }
    const showDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

    // Try to detect which artist this show line refers to
    let artist = 'Unknown';
    for (const [pattern, name] of ARTIST_PATTERNS) {
      if (pattern.test(line)) {
        artist = name;
        break;
      }
    }

    // If no artist found in the line, use the primary artist of the entry
    if (artist === 'Unknown' && artists.length > 0) {
      artist = artists[0].name;
    }

    // Extract venue
    let venue: string | undefined;
    for (const [pattern, name] of VENUE_PATTERNS) {
      if (pattern.test(line)) {
        venue = name;
        break;
      }
    }

    shows.push({ artist, date: showDate, venue });
  }

  return shows;
}

// Song name normalization map
const SONG_NORMALIZATIONS: Record<string, string> = {
  'help': 'Help on the Way',
  'slip': 'Slipknot!',
  'slipknot': 'Slipknot!',
  'franklins tower': "Franklin's Tower",
  'franklins': "Franklin's Tower",
  'franklin': "Franklin's Tower",
  'scarlett': 'Scarlet Begonias',
  'scarlet': 'Scarlet Begonias',
  'fire': 'Fire on the Mountain',
  'fire on the mountain': 'Fire on the Mountain',
  'china cat': 'China Cat Sunflower',
  'rider': 'I Know You Rider',
  'drums': 'Drums',
  'space': 'Space',
  'lovelight': 'Turn On Your Lovelight',
  'sugar mag': 'Sugar Magnolia',
  'sugaree': 'Sugaree',
  'the other one': 'The Other One',
  'dark star': 'Dark Star',
  'liz reed': 'Elizabeth Reed',
  'fishwater': 'Fishwater',
  'fire line': 'Fire Line',
  'tnt': 'Turmoil and Tinfoil',
  'turmoil and tinfoil': 'Turmoil and Tinfoil',
  'turmoil': 'Turmoil and Tinfoil',
};

function normalizeSongName(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 60) return null;

  // Filter out non-song text
  if (/^\d/.test(trimmed)) return null;
  if (/^(And|But|The show|This|I |set |opener|closer|encore|was |is |are |not |really |holy|great|awesome|wow|unreal|sick|dope|sure|ok|lol|ugh)/i.test(trimmed)) return null;
  if (/brought the energy|opener|closer|highlight|probably|apparently|skipping/i.test(trimmed)) return null;
  if (/MMM TASTY|ice bridges|pretty cool|really good|kinda/i.test(trimmed)) return null;

  // Check normalization map
  const lower = trimmed.toLowerCase();
  if (SONG_NORMALIZATIONS[lower]) return SONG_NORMALIZATIONS[lower];

  // Capitalize first letter of each word for consistency
  return trimmed.replace(/\b\w/g, c => c.toUpperCase());
}

function extractTransitions(text: string): string[] {
  const transitions: string[] = [];
  const lines = text.split('\n');

  for (const line of lines) {
    if (line.includes('>') || line.includes('->')) {
      const cleaned = line.replace(/->/g, '>').trim();
      if (cleaned.includes('>') && !cleaned.startsWith('http')) {
        const parts = cleaned.split('>').map(s => s.trim()).filter(Boolean);
        const cleanParts = parts.map(p => {
          const normalized = normalizeSongName(p);
          return normalized || p.trim();
        }).filter(p => p.length > 1);

        if (cleanParts.length >= 2) {
          transitions.push(cleanParts.join(' > '));
        }
      }
    }
  }

  return transitions;
}

function extractSongs(text: string): string[] {
  const songs = new Set<string>();

  // Extract songs from transitions
  const lines = text.split('\n');
  for (const line of lines) {
    if ((line.includes('>') || line.includes('->')) && !line.startsWith('http')) {
      const parts = line.replace(/->/g, '>').split('>').map(s => s.trim()).filter(Boolean);
      for (const part of parts) {
        const normalized = normalizeSongName(part);
        if (normalized) songs.add(normalized);
      }
    }
  }

  // Check for known song abbreviations
  const abbrevs: Record<string, string> = {
    'PITB': 'Playing in the Band',
    'NFA': 'Not Fade Away',
    'UJB': "Uncle John's Band",
    'MMATC': 'Meet Me at the Creek',
    'EMD': 'Eat My Dust',
    'BEW': 'Brown Eyed Women',
    'WRS': 'Weather Report Suite',
    'TnT': 'Turmoil and Tinfoil',
    'DS': 'Dark Star',
    'PAYMH': 'Porch Song',
  };

  for (const [abbrev, full] of Object.entries(abbrevs)) {
    const regex = new RegExp(`\\b${abbrev}\\b`);
    if (regex.test(text)) {
      songs.add(full);
    }
  }

  return Array.from(songs);
}

function scoreSentiment(text: string): number {
  let score = 0;

  // Elongated words (sooooo, fuuuuucks, craaaazy)
  const elongated = text.match(/(\w)\1{3,}/g);
  if (elongated) score += elongated.length * 2;

  // All caps words (3+ chars)
  const caps = text.match(/\b[A-Z]{3,}\b/g);
  if (caps) score += caps.length * 1.5;

  // Exclamation marks
  const exclamations = text.match(/!/g);
  if (exclamations) score += exclamations.length * 0.5;

  // Positive intensity words
  const positiveWords = ['sick', 'insane', 'unreal', 'incredible', 'amazing', 'awesome',
    'unbelievable', 'dope', 'banger', 'fire', 'epic', 'holy shit', 'wow', 'gorgeous',
    'beautiful', 'classic', 'great', 'love', 'favorite', 'fav', 'best', 'rips', 'ripped',
    'incredible', 'ethereal', 'bonkers', 'nutty', 'crazy'];
  for (const word of positiveWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = text.match(regex);
    if (matches) score += matches.length;
  }

  // Negative words (mild)
  const negativeWords = ['meh', 'sucks', 'boring', 'not for me', 'skip', 'overhyped', 'lackluster', 'eh'];
  for (const word of negativeWords) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = text.match(regex);
    if (matches) score -= matches.length;
  }

  // Heart emoji
  if (text.includes('<3') || text.includes('❤') || text.includes('🔥')) score += 2;

  // Normalize to 0-10 range roughly
  return Math.max(0, Math.min(10, score));
}

function extractHighlights(text: string): string[] {
  const highlights: string[] = [];
  const lines = text.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('http')) continue;

    // Lines with elongated words, all caps, exclamations, or strong sentiment
    const hasElongated = /(\w)\1{3,}/.test(trimmed);
    const hasCaps = /\b[A-Z]{3,}\b/.test(trimmed) && !/^[A-Z\s]+$/.test(trimmed);
    const hasExclamation = /!{2,}/.test(trimmed) || (trimmed.includes('!') && trimmed.length < 100);
    const hasStrongWords = /\b(insane|unreal|incredible|holy shit|wow|fire|sick|banger|dope|epic)\b/i.test(trimmed);

    if ((hasElongated || hasCaps || hasExclamation || hasStrongWords) && trimmed.length > 5 && trimmed.length < 200) {
      highlights.push(trimmed);
    }
  }

  return highlights.slice(0, 5); // max 5 highlights per entry
}

// ── Main parser ────────────────────────────────────────────────────────────────

function parseJournal(text: string): JournalEntry[] {
  const entries: JournalEntry[] = [];

  // Remove the email header (first ~6 lines)
  const lines = text.split('\n');
  let startIdx = 0;
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    if (lines[i].match(/^\(?(\d{1,2}\/\d{1,2}\/\d{2,4})\)?$/)) {
      startIdx = i;
      break;
    }
  }

  const content = lines.slice(startIdx).join('\n');

  // Split by date headers
  // Pattern 1: Parenthesized dates like (8/18/24) or (8/30-31 / 9/1) or multiline (\n9/1-9/2\n)
  // Pattern 2: Bare dates on their own line like 2/21/25

  const segments: { header: string; body: string; lineNum: number }[] = [];
  const allLines = content.split('\n');

  let currentHeader = '';
  let currentBody: string[] = [];
  let currentLine = 0;
  let inMultilineHeader = false;
  let multilineHeaderBuf: string[] = [];

  for (let i = 0; i < allLines.length; i++) {
    const line = allLines[i].trim();

    // Handle multi-line parenthesized headers like (\n9/1-9/2\n)
    if (line === '(' && !inMultilineHeader) {
      inMultilineHeader = true;
      multilineHeaderBuf = ['('];
      continue;
    }

    if (inMultilineHeader) {
      multilineHeaderBuf.push(line);
      if (line === ')' || line.endsWith(')')) {
        inMultilineHeader = false;
        const header = multilineHeaderBuf.join(' ').replace(/\(\s+/, '(').replace(/\s+\)/, ')');

        if (currentHeader) {
          segments.push({ header: currentHeader, body: currentBody.join('\n'), lineNum: currentLine });
        }
        currentHeader = header;
        currentBody = [];
        currentLine = i;
        continue;
      }
      continue;
    }

    // Parenthesized date header on one line
    const parenMatch = line.match(/^\([\d\/\-\.\s,andAND]+\)$/);
    if (parenMatch) {
      if (currentHeader) {
        segments.push({ header: currentHeader, body: currentBody.join('\n'), lineNum: currentLine });
      }
      currentHeader = line;
      currentBody = [];
      currentLine = i;
      continue;
    }

    // Bare date header (must be on its own line, after a blank line)
    // Only accept dates in 2024-2026 range as journal headers
    const bareMatch = line.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (bareMatch && i > 0 && allLines[i - 1].trim() === '') {
      const bareYear = bareMatch[3].length === 2 ? parseInt(bareMatch[3]) : parseInt(bareMatch[3]);
      const normalizedYear = bareMatch[3].length === 2
        ? (bareYear >= 50 ? 1900 + bareYear : 2000 + bareYear)
        : bareYear;
      // Only treat as journal entry header if year is 2024-2026
      const isJournalDate = normalizedYear >= 2024 && normalizedYear <= 2026;
      if (!isJournalDate) {
        currentBody.push(allLines[i]);
        continue;
      }
    }
    if (bareMatch && i > 0 && allLines[i - 1].trim() === '') {
      if (currentHeader) {
        segments.push({ header: currentHeader, body: currentBody.join('\n'), lineNum: currentLine });
      }
      currentHeader = `(${line})`;
      currentBody = [];
      currentLine = i;
      continue;
    }

    // Also handle "2026" year marker
    if (line === '2026') {
      continue; // skip year markers
    }

    currentBody.push(allLines[i]);
  }

  // Push last segment
  if (currentHeader) {
    segments.push({ header: currentHeader, body: currentBody.join('\n'), lineNum: currentLine });
  }

  // Process each segment into an entry
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const date = parseHeaderDate(seg.header);
    if (!date) continue;

    const body = seg.body.trim();
    if (!body) continue;

    const artists = detectArtists(body);
    const shows = extractShows(body, artists);
    const transitions = extractTransitions(body);
    const songs = extractSongs(body);
    const venues: string[] = [];

    // Extract venues from body
    for (const [pattern, name] of VENUE_PATTERNS) {
      if (pattern.test(body)) {
        if (!venues.includes(name)) venues.push(name);
      }
    }

    const sentiment = scoreSentiment(body);
    const highlights = extractHighlights(body);
    const wordCount = body.split(/\s+/).filter(Boolean).length;

    entries.push({
      id: i + 1,
      dateHeader: seg.header.replace(/[()]/g, '').trim(),
      date,
      rawText: body,
      artists,
      shows,
      songs,
      transitions,
      venues,
      sentiment,
      highlights,
      wordCount,
    });
  }

  // Post-process: split mega-entries (undated tail content) into smaller sub-entries
  // by blank-line separated blocks
  const finalEntries: JournalEntry[] = [];
  for (const entry of entries) {
    if (entry.wordCount < 400) {
      finalEntries.push(entry);
      continue;
    }

    // Split on double-newline blocks
    const blocks = entry.rawText.split(/\n\n+/).filter(b => b.trim());
    if (blocks.length <= 1) {
      finalEntries.push(entry);
      continue;
    }

    // Group consecutive blocks into sub-entries
    // A new sub-entry starts when a block begins with an artist reference or show date
    let currentBlocks: string[] = [];
    let subEntryIdx = 0;
    let lastDate = entry.date;

    for (const block of blocks) {
      const trimmed = block.trim();
      if (!trimmed) continue;

      // Check if this block starts a new "logical entry" (artist + date reference)
      const hasArtistStart = ARTIST_PATTERNS.some(([p]) => p.test(trimmed.split('\n')[0]));
      const hasDateStart = /^\d{1,2}[\/\.]\d{1,2}[\/\.]\d{2,4}/.test(trimmed.split('\n')[0]);
      const isYearMarker = /^20\d{2}$/.test(trimmed);

      if (isYearMarker) continue;

      if ((hasArtistStart || hasDateStart) && currentBlocks.length > 0) {
        // Flush current blocks as a sub-entry
        const subBody = currentBlocks.join('\n\n');
        const subArtists = detectArtists(subBody);
        const subShows = extractShows(subBody, subArtists);

        // Try to infer date from show dates in the block for better timeline placement
        let subDate = lastDate;
        for (const show of subShows) {
          if (show.date >= '2025-03-01' && show.date <= '2026-12-31') {
            subDate = show.date;
            lastDate = subDate;
            break;
          }
        }

        const subTransitions = extractTransitions(subBody);
        const subSongs = extractSongs(subBody);
        const subVenues: string[] = [];
        for (const [pattern, name] of VENUE_PATTERNS) {
          if (pattern.test(subBody) && !subVenues.includes(name)) subVenues.push(name);
        }

        finalEntries.push({
          id: 0, // will be reassigned
          dateHeader: entry.dateHeader,
          date: subDate,
          rawText: subBody,
          artists: subArtists,
          shows: subShows,
          songs: subSongs,
          transitions: subTransitions,
          venues: subVenues,
          sentiment: scoreSentiment(subBody),
          highlights: extractHighlights(subBody),
          wordCount: subBody.split(/\s+/).filter(Boolean).length,
        });

        currentBlocks = [trimmed];
        subEntryIdx++;
      } else {
        currentBlocks.push(trimmed);
      }
    }

    // Flush remaining blocks
    if (currentBlocks.length > 0) {
      const subBody = currentBlocks.join('\n\n');
      const subArtists = detectArtists(subBody);
      const subShows = extractShows(subBody, subArtists);

      let subDate = lastDate;
      for (const show of subShows) {
        if (show.date >= '2025-03-01' && show.date <= '2026-12-31') {
          subDate = show.date;
          break;
        }
      }

      const subTransitions = extractTransitions(subBody);
      const subSongs = extractSongs(subBody);
      const subVenues: string[] = [];
      for (const [pattern, name] of VENUE_PATTERNS) {
        if (pattern.test(subBody) && !subVenues.includes(name)) subVenues.push(name);
      }

      finalEntries.push({
        id: 0,
        dateHeader: entry.dateHeader,
        date: subDate,
        rawText: subBody,
        artists: subArtists,
        shows: subShows,
        songs: subSongs,
        transitions: subTransitions,
        venues: subVenues,
        sentiment: scoreSentiment(subBody),
        highlights: extractHighlights(subBody),
        wordCount: subBody.split(/\s+/).filter(Boolean).length,
      });
    }
  }

  // Reassign IDs
  finalEntries.forEach((e, i) => e.id = i + 1);

  return finalEntries;
}

// ── Run ────────────────────────────────────────────────────────────────────────

const journalPath = '/Users/robdiorio/powerplay/dojo/music.txt';
const outputPath = path.resolve(__dirname, '..', 'src', 'data', 'parsed-journal.json');

console.log('Reading journal from:', journalPath);
const raw = fs.readFileSync(journalPath, 'utf-8');

console.log('Parsing...');
const entries = parseJournal(raw);

console.log(`Parsed ${entries.length} entries`);

// Quick stats
const allArtists = new Map<string, number>();
for (const entry of entries) {
  for (const a of entry.artists) {
    allArtists.set(a.name, (allArtists.get(a.name) || 0) + a.count);
  }
}

console.log('\nTop artists by mention count:');
const sortedArtists = [...allArtists.entries()].sort((a, b) => b[1] - a[1]);
for (const [name, count] of sortedArtists.slice(0, 15)) {
  console.log(`  ${name}: ${count}`);
}

const allShows = entries.flatMap(e => e.shows);
console.log(`\nTotal shows referenced: ${allShows.length}`);

const allSongs = new Set(entries.flatMap(e => e.songs));
console.log(`Unique songs mentioned: ${allSongs.size}`);

const allTransitions = entries.flatMap(e => e.transitions);
console.log(`Transitions (> sequences): ${allTransitions.length}`);

fs.writeFileSync(outputPath, JSON.stringify(entries, null, 2));
console.log(`\nOutput written to: ${outputPath}`);
