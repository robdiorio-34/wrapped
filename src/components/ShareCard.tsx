import { forwardRef } from 'react';
import stats from '@/data/stats.json';

const topArtists = stats.artistRankings.slice(0, 5);

const ARTIST_COLORS: Record<string, string> = {
  'Billy Strings': '#22c55e',
  'Grateful Dead': '#ef4444',
  'Goose': '#3b82f6',
  'Daniel Donato': '#f59e0b',
  'Sturgill Simpson': '#8b5cf6',
  'Mountain Grass Unit': '#06b6d4',
  'Widespread Panic': '#f97316',
  'Eggy': '#ec4899',
  'Bob Weir': '#6366f1',
  'Leftover Salmon': '#14b8a6',
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * A self-contained card designed to be rendered off-screen
 * and captured as a shareable image via html-to-image.
 *
 * Fixed 1080x1080 dimensions, all styles are inline so the
 * capture is independent of any external CSS.
 */
const ShareCard = forwardRef<HTMLDivElement>(function ShareCard(_props, ref) {
  const numberOne = topArtists[0];
  const accentColor = ARTIST_COLORS[numberOne.name] || '#22c55e';

  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1080,
        background: 'linear-gradient(135deg, #0a0a0a 0%, #0a1a0a 40%, #0f1a2a 100%)',
        color: '#ededed',
        fontFamily:
          "'Space Grotesk', 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif",
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 80,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative glow circle behind #1 artist */}
      <div
        style={{
          position: 'absolute',
          width: 600,
          height: 600,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${accentColor}18 0%, transparent 70%)`,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -55%)',
          pointerEvents: 'none',
        }}
      />

      {/* Header label */}
      <div
        style={{
          fontSize: 18,
          letterSpacing: 6,
          textTransform: 'uppercase',
          color: '#a1a1aa',
          marginBottom: 12,
        }}
      >
        Music Listening Journal
      </div>

      {/* Wrapped title */}
      <div
        style={{
          fontSize: 64,
          fontWeight: 700,
          background: 'linear-gradient(135deg, #22c55e, #3b82f6, #8b5cf6)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          lineHeight: 1.1,
          marginBottom: 48,
        }}
      >
        Wrapped
      </div>

      {/* #1 Artist */}
      <div
        style={{
          fontSize: 16,
          letterSpacing: 4,
          textTransform: 'uppercase',
          color: '#a1a1aa',
          marginBottom: 8,
        }}
      >
        #1 Artist
      </div>
      <div
        style={{
          fontSize: 72,
          fontWeight: 700,
          color: accentColor,
          textShadow: `0 0 40px ${accentColor}66`,
          lineHeight: 1.1,
          marginBottom: 48,
          textAlign: 'center',
        }}
      >
        {numberOne.name}
      </div>

      {/* Stats grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 40,
          textAlign: 'center',
          marginBottom: 60,
        }}
      >
        {[
          { value: stats.totalEntries, label: 'Entries' },
          { value: stats.totalShows, label: 'Shows' },
          { value: stats.uniqueArtists, label: 'Artists' },
        ].map(({ value, label }) => (
          <div key={label}>
            <div
              style={{
                fontSize: 48,
                fontWeight: 700,
                fontFamily: "'JetBrains Mono', monospace",
                color: '#ededed',
              }}
            >
              {value}
            </div>
            <div
              style={{
                fontSize: 14,
                letterSpacing: 3,
                textTransform: 'uppercase',
                color: '#a1a1aa',
                marginTop: 4,
              }}
            >
              {label}
            </div>
          </div>
        ))}
      </div>

      {/* Date range */}
      <div
        style={{
          fontSize: 16,
          color: '#71717a',
          marginBottom: 8,
        }}
      >
        {formatDate(stats.dateRange.start)} — {formatDate(stats.dateRange.end)}
      </div>

      {/* Top 5 artist names row */}
      <div
        style={{
          display: 'flex',
          gap: 24,
          marginBottom: 48,
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        {topArtists.slice(1, 5).map((artist, i) => (
          <div
            key={artist.name}
            style={{
              fontSize: 14,
              color: ARTIST_COLORS[artist.name] || '#a1a1aa',
              opacity: 0.7,
            }}
          >
            #{i + 2} {artist.name}
          </div>
        ))}
      </div>

      {/* Branding */}
      <div
        style={{
          position: 'absolute',
          bottom: 48,
          fontSize: 14,
          letterSpacing: 3,
          textTransform: 'uppercase',
          color: '#52525b',
        }}
      >
        My Music Journal Wrapped
      </div>
    </div>
  );
});

export default ShareCard;
