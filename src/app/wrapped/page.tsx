'use client';

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Home, BarChart3, RotateCcw, Share2 } from 'lucide-react';
import Link from 'next/link';
import stats from '@/data/stats.json';
import { ARTIST_COLORS, DEFAULT_ARTIST_COLOR } from '@/lib/constants';
import ShareCard from '@/components/ShareCard';
import { shareImage } from '@/lib/share';

const BG_COLORS = [
  '#0a0a0a', '#0a1a0a', '#0a0a1a', '#1a0a1a', '#0a1a1a',
  '#1a1a0a', '#0f0a1a', '#0a0f0a', '#1a0a0a', '#0a0a1f',
  '#0f1a0a', '#1a0f0a', '#0a1a0f', '#0a0f1a', '#1a0a0f',
  '#0f0f0a', '#0a0f0f', '#1a0f1a', '#0f1a1a',
];

interface StoryCard {
  id: string;
  title: string;
  bgColor: string;
  accentColor: string;
  content: React.ReactNode;
}

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function useStoryCards(onReplay: () => void, onShare?: () => void): StoryCard[] {
  const topArtists = stats.artistRankings.slice(0, 5);
  const billy = stats.artistRankings[0];
  const dead = stats.artistRankings[1];
  const billyDays = Math.round(stats.daysSpan / billy.entryCount);

  // Fix #5: Memoize particle positions to avoid hydration mismatch
  const particlePositions = useMemo(() =>
    Array.from({ length: 20 }).map(() => ({
      x: (Math.random() - 0.5) * 400,
      y: (Math.random() - 0.5) * 400,
      delay: 0.5 + Math.random() * 0.5,
    })),
    []
  );

  // Fix #4: Format date range from data
  const dateStart = formatDateLabel(stats.dateRange.start);
  const dateEnd = formatDateLabel(stats.dateRange.end);

  // Sentiment analysis for the journey slide
  const sentimentData = stats.sentimentOverTime;
  const highestSentiment = useMemo(() => {
    let best = sentimentData[0];
    for (const d of sentimentData) {
      if (d.sentiment > best.sentiment) best = d;
    }
    return best;
  }, [sentimentData]);

  const lowestSentiment = useMemo(() => {
    // Find lowest non-zero or the actual lowest
    let worst = sentimentData[0];
    for (const d of sentimentData) {
      if (d.sentiment < worst.sentiment) worst = d;
    }
    return worst;
  }, [sentimentData]);

  // Aggregate sentiment by month for the sparkline
  const monthlyAvg = useMemo(() => {
    const buckets: Record<string, { sum: number; count: number }> = {};
    for (const d of sentimentData) {
      const month = d.date.slice(0, 7); // "2024-08"
      if (!buckets[month]) buckets[month] = { sum: 0, count: 0 };
      buckets[month].sum += d.sentiment;
      buckets[month].count += 1;
    }
    return Object.entries(buckets)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, { sum, count }]) => ({
        month,
        avg: sum / count,
        label: new Date(month + '-01T00:00:00').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      }));
  }, [sentimentData]);

  const maxAvg = useMemo(() => Math.max(...monthlyAvg.map(m => m.avg), 1), [monthlyAvg]);

  return [
    // 1. Intro
    {
      id: 'intro',
      title: '',
      bgColor: BG_COLORS[0],
      accentColor: '#22c55e',
      content: (
        <div className="flex flex-col items-center justify-center text-center">
          <motion.p
            className="mb-4 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            Music Listening Journal
          </motion.p>
          <motion.h1
            className="mb-6 font-[family-name:var(--font-space-grotesk)] text-5xl font-bold sm:text-7xl"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 100 }}
          >
            <span className="gradient-text">Wrapped</span>
          </motion.h1>
          <motion.p
            className="text-xl text-muted-foreground"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            {dateStart} — {dateEnd}
          </motion.p>
          <motion.p
            className="mt-2 text-sm text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
          >
            Tap or swipe to continue
          </motion.p>
        </div>
      ),
    },

    // 2. Total Stats — with contextual comparisons
    {
      id: 'total-stats',
      title: 'By the Numbers',
      bgColor: BG_COLORS[1],
      accentColor: '#22c55e',
      content: (
        <div className="flex flex-col items-center justify-center text-center">
          <motion.p className="mb-8 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Your listening in numbers
          </motion.p>
          <div className="grid grid-cols-2 gap-x-12 gap-y-8">
            {[
              { label: 'Journal Entries', value: stats.totalEntries, comparison: 'almost one per day' },
              { label: 'Words Written', value: stats.totalWords.toLocaleString(), comparison: "that's a novella" },
              { label: 'Shows Listened', value: stats.totalShows, comparison: `across ${stats.daysSpan} days` },
              { label: 'Artists Explored', value: stats.uniqueArtists, comparison: 'genres and generations' },
              { label: 'Journaling Streak', value: `${stats.streaks.longest}d`, comparison: 'two straight weeks' },
              { label: 'Song Transitions', value: stats.totalTransitions, comparison: 'segues tracked with >' },
            ].map(({ label, value, comparison }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.15 }}
              >
                <div className="font-[family-name:var(--font-jetbrains-mono)] text-4xl font-bold text-accent sm:text-5xl">
                  {value}
                </div>
                <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
                <div className="mt-0.5 text-[10px] italic text-muted-foreground/60">{comparison}</div>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },

    // 3. Top Artist #5
    {
      id: 'top5',
      title: '#5',
      bgColor: BG_COLORS[2],
      accentColor: ARTIST_COLORS[topArtists[4]?.name] || DEFAULT_ARTIST_COLOR,
      content: (
        <ArtistRevealCard rank={5} artist={topArtists[4]} total={topArtists[0].entryCount} />
      ),
    },

    // 4. Top Artist #4
    {
      id: 'top4',
      title: '#4',
      bgColor: BG_COLORS[3],
      accentColor: ARTIST_COLORS[topArtists[3]?.name] || DEFAULT_ARTIST_COLOR,
      content: (
        <ArtistRevealCard rank={4} artist={topArtists[3]} total={topArtists[0].entryCount} />
      ),
    },

    // 5. Top Artist #3
    {
      id: 'top3',
      title: '#3',
      bgColor: BG_COLORS[4],
      accentColor: ARTIST_COLORS[topArtists[2]?.name] || DEFAULT_ARTIST_COLOR,
      content: (
        <ArtistRevealCard rank={3} artist={topArtists[2]} total={topArtists[0].entryCount} />
      ),
    },

    // 6. Top Artist #2
    {
      id: 'top2',
      title: '#2',
      bgColor: BG_COLORS[5],
      accentColor: ARTIST_COLORS[topArtists[1]?.name] || DEFAULT_ARTIST_COLOR,
      content: (
        <ArtistRevealCard rank={2} artist={topArtists[1]} total={topArtists[0].entryCount} />
      ),
    },

    // 7. Top Artist #1 — THE REVEAL (with memoized particles)
    {
      id: 'top1',
      title: '#1',
      bgColor: '#0a1a0a',
      accentColor: '#22c55e',
      content: (
        <div className="flex flex-col items-center justify-center text-center">
          <motion.p
            className="mb-4 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          >
            Your #1 Artist
          </motion.p>
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 80, damping: 12 }}
          >
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-6xl font-bold sm:text-8xl glow-text-green"
              style={{ color: '#22c55e' }}>
              {topArtists[0].name}
            </h2>
          </motion.div>
          <motion.div
            className="mt-8 space-y-2"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
          >
            <p className="font-[family-name:var(--font-jetbrains-mono)] text-3xl font-bold">{billy.entryCount} entries</p>
            <p className="text-muted-foreground">
              That&apos;s roughly one entry every <span className="font-bold text-accent">{billyDays} days</span>
            </p>
            <p className="text-sm text-muted-foreground mt-4">{billy.showCount} shows listened</p>
          </motion.div>
          {/* Particle burst effect — positions memoized to prevent hydration mismatch */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {particlePositions.map((p, i) => (
              <motion.div
                key={i}
                className="absolute h-2 w-2 rounded-full"
                style={{
                  backgroundColor: '#22c55e',
                  left: '50%',
                  top: '50%',
                }}
                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0, 1, 0.5],
                  x: p.x,
                  y: p.y,
                }}
                transition={{ delay: p.delay, duration: 1.5, ease: 'easeOut' }}
              />
            ))}
          </div>
        </div>
      ),
    },

    // 8. Billy Deep Dive
    {
      id: 'billy-deep',
      title: 'Billy Deep Dive',
      bgColor: '#0a1a0a',
      accentColor: '#22c55e',
      content: (
        <div className="flex flex-col items-center justify-center text-center max-w-lg mx-auto">
          <motion.p className="mb-2 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            The Billy Strings Obsession
          </motion.p>
          <motion.h2 className="mb-8 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <span style={{ color: '#22c55e' }}>One show every {billyDays} days</span>
          </motion.h2>
          <div className="space-y-4 text-left w-full">
            {[
              'Started with 7/31/21 Gilford NH on a train ride',
              `${billy.showCount} total shows explored`,
              'From Highway Prayers to the Europe run',
              'Fire Line > Reuben\'s Train became a signature combo',
              '"Guitar Peace > Fearless is still the best opener"',
            ].map((line, i) => (
              <motion.p
                key={i}
                className="text-muted-foreground border-l-2 border-green-500/30 pl-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.2 }}
              >
                {line}
              </motion.p>
            ))}
          </div>
        </div>
      ),
    },

    // 9. Grateful Dead Deep Dive (NEW)
    {
      id: 'dead-deep',
      title: 'Dead Deep Dive',
      bgColor: '#1a0505',
      accentColor: '#ef4444',
      content: (
        <div className="flex flex-col items-center justify-center text-center max-w-lg mx-auto">
          <motion.p className="mb-2 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Down the Rabbit Hole
          </motion.p>
          <motion.h2 className="mb-6 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <span style={{ color: '#ef4444' }}>The Grateful Dead</span>
          </motion.h2>
          <motion.p
            className="mb-6 text-muted-foreground text-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
          >
            {dead.entryCount} entries &middot; {dead.showCount} shows &middot; spanning five decades
          </motion.p>
          <div className="space-y-4 text-left w-full">
            {[
              `The 1970s golden era dominates: ${stats.deadShowsByDecade.find(d => d.decade === '1970s')?.count || 28} shows from the heart of the Dead`,
              `${stats.deadShowsByDecade.find(d => d.decade === '1960s')?.count || 8} shows from the psychedelic 60s — where it all began`,
              `${stats.deadShowsByDecade.find(d => d.decade === '1980s')?.count || 17} shows from the 80s revival years`,
              'Top songs: The Other One, Playing in the Band, St. Stephen',
              'From Winterland to the Felt Forum to MSG',
              '"UJB > Supplication > UJB — a treat"',
            ].map((line, i) => (
              <motion.p
                key={i}
                className="text-muted-foreground border-l-2 border-red-500/30 pl-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.18 }}
              >
                {line}
              </motion.p>
            ))}
          </div>
        </div>
      ),
    },

    // 10. Top Songs
    {
      id: 'top-songs',
      title: 'Top Songs',
      bgColor: BG_COLORS[7],
      accentColor: '#3b82f6',
      content: (
        <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto">
          <motion.p className="mb-6 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Most mentioned songs
          </motion.p>
          <div className="space-y-3 w-full">
            {stats.topSongs.slice(0, 8).map((song, i) => (
              <motion.div
                key={song.song}
                className="flex items-center gap-3"
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
              >
                <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground w-4">{i + 1}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{song.song}</span>
                    <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground">{song.count}x</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-blue-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${(song.count / stats.topSongs[0].count) * 100}%` }}
                      transition={{ delay: 0.5 + i * 0.1, duration: 0.8 }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },

    // 11. Segue King
    {
      id: 'segue-king',
      title: 'Segue King',
      bgColor: BG_COLORS[8],
      accentColor: '#f59e0b',
      content: (
        <div className="flex flex-col items-center justify-center text-center max-w-lg mx-auto">
          <motion.p className="mb-4 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            {stats.totalTransitions} segues tracked with &gt;
          </motion.p>
          <motion.h2 className="mb-8 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            Top Transitions
          </motion.h2>
          <div className="space-y-4 w-full">
            {stats.topTransitions.slice(0, 6).map((t, i) => (
              <motion.div
                key={`${t.from}-${t.to}`}
                className="flex items-center justify-between rounded-lg border border-border bg-muted/50 px-4 py-3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.12 }}
              >
                <span className="text-sm">
                  <span className="text-foreground">{t.from}</span>
                  <span className="mx-2 text-amber-500 font-bold">&gt;</span>
                  <span className="text-foreground">{t.to}</span>
                </span>
                <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground">{t.count}x</span>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },

    // 12. Sentiment Journey (NEW)
    {
      id: 'sentiment-journey',
      title: 'Sentiment Journey',
      bgColor: '#0a0a1f',
      accentColor: '#a78bfa',
      content: (
        <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto">
          <motion.p className="mb-2 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Your Emotional Journey
          </motion.p>
          <motion.p
            className="mb-6 text-xs text-muted-foreground/60"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
          >
            Average sentiment by month — higher means more excited
          </motion.p>

          {/* SVG Sparkline */}
          <motion.div
            className="w-full mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <svg viewBox={`0 0 ${monthlyAvg.length * 40} 120`} className="w-full h-28" preserveAspectRatio="none">
              <defs>
                <linearGradient id="sentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Area fill */}
              <motion.path
                d={(() => {
                  const w = monthlyAvg.length * 40;
                  const points = monthlyAvg.map((m, i) => {
                    const x = (i / (monthlyAvg.length - 1)) * (w - 20) + 10;
                    const y = 110 - (m.avg / maxAvg) * 90;
                    return `${x},${y}`;
                  });
                  return `M10,110 L${points.join(' L')} L${(w - 10)},110 Z`;
                })()}
                fill="url(#sentGrad)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: 1 }}
              />
              {/* Line */}
              <motion.path
                d={(() => {
                  const w = monthlyAvg.length * 40;
                  const points = monthlyAvg.map((m, i) => {
                    const x = (i / (monthlyAvg.length - 1)) * (w - 20) + 10;
                    const y = 110 - (m.avg / maxAvg) * 90;
                    return `${x},${y}`;
                  });
                  return `M${points.join(' L')}`;
                })()}
                fill="none"
                stroke="#a78bfa"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.6, duration: 1.5, ease: 'easeInOut' }}
              />
              {/* Dots */}
              {monthlyAvg.map((m, i) => {
                const w = monthlyAvg.length * 40;
                const x = (i / (monthlyAvg.length - 1)) * (w - 20) + 10;
                const y = 110 - (m.avg / maxAvg) * 90;
                return (
                  <motion.circle
                    key={m.month}
                    cx={x}
                    cy={y}
                    r="3"
                    fill="#a78bfa"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.8 + i * 0.06 }}
                  />
                );
              })}
            </svg>
            {/* Month labels */}
            <div className="flex justify-between mt-1 px-1">
              {monthlyAvg.filter((_, i) => i % Math.ceil(monthlyAvg.length / 6) === 0 || i === monthlyAvg.length - 1).map(m => (
                <span key={m.month} className="text-[9px] text-muted-foreground/50">{m.label}</span>
              ))}
            </div>
          </motion.div>

          {/* Highest and lowest moments */}
          <div className="grid grid-cols-2 gap-4 w-full">
            <motion.div
              className="rounded-lg border border-purple-500/20 p-3 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
            >
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Peak Moment</div>
              <div className="font-[family-name:var(--font-jetbrains-mono)] text-2xl font-bold text-purple-400">{highestSentiment.sentiment}</div>
              <div className="text-xs text-muted-foreground mt-1">{highestSentiment.label}</div>
            </motion.div>
            <motion.div
              className="rounded-lg border border-purple-500/20 p-3 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.35 }}
            >
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Calm Moment</div>
              <div className="font-[family-name:var(--font-jetbrains-mono)] text-2xl font-bold text-purple-400">{lowestSentiment.sentiment}</div>
              <div className="text-xs text-muted-foreground mt-1">{lowestSentiment.label}</div>
            </motion.div>
          </div>
        </div>
      ),
    },

    // 13. Eras
    {
      id: 'eras',
      title: 'Your Eras',
      bgColor: BG_COLORS[9],
      accentColor: '#8b5cf6',
      content: (
        <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto overflow-y-auto max-h-[70vh] no-scrollbar">
          <motion.p className="mb-6 text-sm uppercase tracking-widest text-muted-foreground flex-shrink-0"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Listening Eras
          </motion.p>
          <div className="space-y-3 w-full">
            {stats.eras.slice(0, 5).map((era, i) => (
              <motion.div
                key={era.period}
                className="rounded-lg border border-border p-3"
                style={{ borderColor: `${era.color}30` }}
                initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.12 }}
              >
                <h3 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-sm" style={{ color: era.color }}>
                  {era.period}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">{era.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },

    // 14. Emotional Peaks
    {
      id: 'quotes',
      title: 'Hot Takes',
      bgColor: BG_COLORS[10],
      accentColor: '#ef4444',
      content: (
        <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto">
          <motion.p className="mb-6 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Your most unhinged reactions
          </motion.p>
          <div className="space-y-3 w-full">
            {stats.topQuotes.slice(0, 8).map((quote, i) => (
              <motion.p
                key={i}
                className="text-sm italic text-muted-foreground border-l-2 border-red-500/30 pl-3"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.12 }}
              >
                &ldquo;{quote}&rdquo;
              </motion.p>
            ))}
          </div>
        </div>
      ),
    },

    // 15. Dead Head Stats
    {
      id: 'dead-stats',
      title: 'Dead Head',
      bgColor: '#1a0a0a',
      accentColor: '#ef4444',
      content: (
        <div className="flex flex-col items-center justify-center text-center max-w-lg mx-auto">
          <motion.p className="mb-4 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Grateful Dead Listening
          </motion.p>
          <motion.h2 className="mb-8 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
            style={{ color: '#ef4444' }}>
            Shows by Decade
          </motion.h2>
          <div className="grid grid-cols-2 gap-6 w-full">
            {stats.deadShowsByDecade.map((d, i) => (
              <motion.div
                key={d.decade}
                className="rounded-lg border border-red-500/20 p-4"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + i * 0.15 }}
              >
                <div className="font-[family-name:var(--font-jetbrains-mono)] text-3xl font-bold text-red-400">{d.count}</div>
                <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">{d.decade}</div>
              </motion.div>
            ))}
          </div>
        </div>
      ),
    },

    // 16. Venues
    {
      id: 'venues',
      title: 'Venues',
      bgColor: BG_COLORS[12],
      accentColor: '#06b6d4',
      content: (
        <div className="flex flex-col items-center justify-center text-center max-w-lg mx-auto">
          <motion.p className="mb-6 text-sm uppercase tracking-widest text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
            Iconic Venues
          </motion.p>
          <div className="flex flex-wrap justify-center gap-3">
            {stats.topVenues.map((v, i) => (
              <motion.span
                key={v.venue}
                className="rounded-full border border-cyan-500/20 bg-cyan-500/5 px-4 py-2 text-sm"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.08, type: 'spring', stiffness: 200 }}
              >
                {v.venue} <span className="text-muted-foreground text-xs">({v.count})</span>
              </motion.span>
            ))}
          </div>
        </div>
      ),
    },

    // 17. RIP Tribute
    {
      id: 'tribute',
      title: 'In Memoriam',
      bgColor: '#0a0a0a',
      accentColor: '#a1a1aa',
      content: (
        <div className="flex flex-col items-center justify-center text-center max-w-md mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 1 }}
          >
            <p className="mb-8 text-sm uppercase tracking-widest text-muted-foreground">In Memoriam</p>
            <div className="space-y-6">
              {stats.tributes.map((t, i) => (
                <motion.div
                  key={t.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.3 }}
                >
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold">{t.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{t.note}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      ),
    },

    // 18. Closing — with Replay button
    {
      id: 'closing',
      title: 'The End',
      bgColor: '#0a0a0a',
      accentColor: '#22c55e',
      content: (
        <div className="flex flex-col items-center justify-center text-center">
          <motion.h2
            className="mb-4 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold sm:text-5xl gradient-text"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            Keep Listening
          </motion.h2>
          <motion.p
            className="mb-8 text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            The music never stops.
          </motion.p>
          <motion.div
            className="flex flex-col gap-4 sm:flex-row"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
          >
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-black hover:bg-accent/90 transition-all"
            >
              <BarChart3 className="h-4 w-4" />
              Explore Dashboard
            </Link>
            <button
              onClick={onReplay}
              className="flex items-center gap-2 rounded-full border border-accent/50 px-6 py-3 text-sm font-semibold text-accent hover:bg-accent/10 transition-all"
            >
              <RotateCcw className="h-4 w-4" />
              Watch Again
            </button>
            <button
              onClick={onShare}
              className="flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-muted transition-all"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <Link
              href="/"
              className="flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-semibold hover:bg-muted transition-all"
            >
              <Home className="h-4 w-4" />
              Back Home
            </Link>
          </motion.div>
        </div>
      ),
    },
  ];
}

function ArtistRevealCard({ rank, artist, total }: { rank: number; artist: typeof stats.artistRankings[0]; total: number }) {
  const color = ARTIST_COLORS[artist?.name] || DEFAULT_ARTIST_COLOR;
  return (
    <div className="flex flex-col items-center justify-center text-center">
      <motion.p className="mb-2 text-sm uppercase tracking-widest text-muted-foreground"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        #{rank}
      </motion.p>
      <motion.h2
        className="mb-4 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold sm:text-6xl"
        style={{ color }}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, type: 'spring', stiffness: 100 }}
      >
        {artist.name}
      </motion.h2>
      <motion.div
        className="space-y-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <p className="font-[family-name:var(--font-jetbrains-mono)] text-2xl font-bold">{artist.entryCount} entries</p>
        <p className="text-sm text-muted-foreground">{artist.showCount} shows</p>
        <div className="mt-4 h-2 w-48 mx-auto rounded-full bg-muted overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: color }}
            initial={{ width: 0 }}
            animate={{ width: `${(artist.entryCount / total) * 100}%` }}
            transition={{ delay: 1, duration: 1 }}
          />
        </div>
      </motion.div>
    </div>
  );
}

export default function WrappedPage() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const shareCardRef = useRef<HTMLDivElement>(null);

  // Fix #7: Replay handler resets to slide 0
  const handleReplay = useCallback(() => {
    setDirection(-1);
    setCurrentIndex(0);
  }, []);

  const handleShare = useCallback(() => {
    if (shareCardRef.current) {
      shareImage(shareCardRef.current);
    }
  }, []);

  const cards = useStoryCards(handleReplay, handleShare);

  const goNext = useCallback(() => {
    if (currentIndex < cards.length - 1) {
      setDirection(1);
      setCurrentIndex(prev => prev + 1);
    }
  }, [currentIndex, cards.length]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex(prev => prev - 1);
    }
  }, [currentIndex]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev]);

  // Touch/swipe handling
  const [touchStart, setTouchStart] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
    setTouchStart(null);
  };

  const currentCard = cards[currentIndex];

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir < 0 ? 300 : -300,
      opacity: 0,
    }),
  };

  return (
    <div
      className="fixed inset-0 story-bg-transition flex flex-col"
      style={{ backgroundColor: currentCard.bgColor }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Progress bar */}
      <div className="flex gap-1 p-4 pt-6">
        {cards.map((_, i) => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full overflow-hidden"
            style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
          >
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: currentCard.accentColor }}
              initial={false}
              animate={{ width: i < currentIndex ? '100%' : i === currentIndex ? '100%' : '0%' }}
              transition={{ duration: 0.3 }}
            />
          </div>
        ))}
      </div>

      {/* Mobile slide counter — visible on all screen sizes */}
      <div className="flex justify-center pb-1 sm:hidden">
        <span className="font-[family-name:var(--font-jetbrains-mono)] text-[10px] text-muted-foreground/60">
          {currentIndex + 1} / {cards.length}
        </span>
      </div>

      {/* Card content */}
      <div className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 flex items-center justify-center p-6"
          >
            {currentCard.content}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Click zones for navigation */}
      <div className="absolute inset-0 flex pointer-events-none" style={{ top: '3rem' }}>
        <div
          className="w-1/3 h-full pointer-events-auto cursor-pointer"
          onClick={goPrev}
        />
        <div className="w-1/3 h-full" />
        <div
          className="w-1/3 h-full pointer-events-auto cursor-pointer"
          onClick={goNext}
        />
      </div>

      {/* Navigation buttons (desktop) */}
      <div className="hidden sm:flex absolute bottom-8 left-1/2 -translate-x-1/2 items-center gap-4">
        <button
          onClick={goPrev}
          disabled={currentIndex === 0}
          className="rounded-full border border-border bg-card/50 p-2 backdrop-blur transition-all hover:bg-card disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground">
          {currentIndex + 1} / {cards.length}
        </span>
        <button
          onClick={goNext}
          disabled={currentIndex === cards.length - 1}
          className="rounded-full border border-border bg-card/50 p-2 backdrop-blur transition-all hover:bg-card disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Skip to dashboard */}
      <div className="absolute top-6 right-4">
        <Link
          href="/dashboard"
          className="rounded-full border border-border bg-card/50 px-3 py-1.5 text-xs backdrop-blur hover:bg-card transition-all"
        >
          Skip
        </Link>
      </div>

      {/* Off-screen ShareCard for image capture */}
      <div
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        <ShareCard ref={shareCardRef} />
      </div>
    </div>
  );
}
