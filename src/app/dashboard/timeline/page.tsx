'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Navbar } from '@/components/ui/Navbar';
import { Badge } from '@/components/ui/Badge';
import entries from '@/data/parsed-journal.json';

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
  'Dead & Company': '#f87171',
  'Phish': '#ef4444',
  'King Gizzard': '#a855f7',
  'JRAD': '#ef4444',
  'Allman Brothers Band': '#d97706',
  'Phil Lesh': '#818cf8',
};

interface Entry {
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

export default function TimelinePage() {
  const [filter, setFilter] = useState('');

  const filteredEntries = useMemo(() => {
    const sorted = [...(entries as Entry[])].sort((a, b) => a.date.localeCompare(b.date));
    if (!filter) return sorted;
    return sorted.filter(e =>
      e.artists.some(a => a.name.toLowerCase().includes(filter.toLowerCase())) ||
      e.rawText.toLowerCase().includes(filter.toLowerCase())
    );
  }, [filter]);

  // Group by month
  const grouped = useMemo(() => {
    const groups = new Map<string, Entry[]>();
    for (const entry of filteredEntries) {
      const month = entry.date.substring(0, 7);
      if (!groups.has(month)) groups.set(month, []);
      groups.get(month)!.push(entry);
    }
    return groups;
  }, [filteredEntries]);

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-bold">Timeline</h1>
            <p className="text-muted-foreground mt-1">Your listening journey, chronologically</p>
          </motion.div>

          {/* Filter */}
          <div className="mb-8">
            <input
              type="text"
              placeholder="Filter by artist or keyword..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full max-w-sm rounded-lg border border-border bg-card px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/50"
            />
          </div>

          {/* Timeline */}
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border sm:left-8" />

            {[...grouped.entries()].map(([month, monthEntries]) => {
              const [y, m] = month.split('-');
              const monthLabel = `${monthNames[parseInt(m) - 1]} ${y}`;

              return (
                <div key={month} className="mb-8">
                  {/* Month header */}
                  <motion.div
                    className="relative mb-4 flex items-center gap-4 pl-10 sm:pl-14"
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                  >
                    <div className="absolute left-2.5 sm:left-6.5 h-3 w-3 rounded-full bg-accent" />
                    <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-accent">
                      {monthLabel}
                    </h2>
                    <span className="text-xs text-muted-foreground">{monthEntries.length} entries</span>
                  </motion.div>

                  {/* Entries */}
                  <div className="space-y-3 pl-10 sm:pl-14">
                    {monthEntries.map((entry) => (
                      <motion.div
                        key={entry.id}
                        className="relative rounded-lg border border-border bg-card p-4 transition-all hover:border-accent/20"
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                      >
                        <div className="absolute -left-[1.85rem] sm:-left-[1.85rem] top-5 h-2 w-2 rounded-full bg-border" />

                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground">
                                {entry.dateHeader}
                              </span>
                              {entry.artists.slice(0, 3).map(a => (
                                <Badge key={a.name} color={ARTIST_COLORS[a.name] || '#6b7280'}>
                                  {a.name}
                                </Badge>
                              ))}
                            </div>

                            {/* Preview text */}
                            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                              {entry.rawText.split('\n').filter(l => l.trim()).slice(0, 2).join(' ')}
                            </p>

                            {/* Songs/transitions */}
                            {entry.transitions.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {entry.transitions.slice(0, 2).map((t, i) => (
                                  <span key={i} className="text-xs text-amber-500/80 bg-amber-500/5 rounded px-2 py-0.5">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Highlights */}
                            {entry.highlights.length > 0 && (
                              <p className="mt-2 text-xs italic text-muted-foreground/70 border-l-2 border-accent/20 pl-2">
                                &ldquo;{entry.highlights[0]}&rdquo;
                              </p>
                            )}
                          </div>

                          {/* Sentiment indicator */}
                          {entry.sentiment > 0 && (
                            <div
                              className="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold"
                              style={{
                                backgroundColor: entry.sentiment > 6 ? '#22c55e15' : entry.sentiment > 3 ? '#f59e0b15' : '#6b728015',
                                color: entry.sentiment > 6 ? '#22c55e' : entry.sentiment > 3 ? '#f59e0b' : '#6b7280',
                              }}
                            >
                              {entry.sentiment}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </>
  );
}
