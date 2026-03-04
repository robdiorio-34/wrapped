'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, LineChart, Line, CartesianGrid, Cell,
} from 'recharts';
import { BookOpen, Music, Calendar, TrendingUp, Flame, Clock, Search } from 'lucide-react';
import { Navbar } from '@/components/ui/Navbar';
import { Card } from '@/components/ui/Card';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Badge } from '@/components/ui/Badge';
import stats from '@/data/stats.json';

const ARTIST_COLORS: Record<string, string> = {
  'Billy Strings': '#22c55e',
  'Grateful Dead': '#ef4444',
  'Goose': '#3b82f6',
  'Daniel Donato': '#f59e0b',
  'Sturgill Simpson': '#8b5cf6',
  'Mountain Grass Unit': '#06b6d4',
  'Widespread Panic': '#f97316',
  'Eggy': '#ec4899',
  'Leftover Salmon': '#14b8a6',
  'King Gizzard': '#a855f7',
  'Bob Weir': '#6366f1',
  'Phish': '#ef4444',
  'JRAD': '#ef4444',
  'Dead & Company': '#f87171',
  'Allman Brothers Band': '#d97706',
};

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-xl">
      <p className="font-medium">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-muted-foreground">{p.name}: <span className="font-semibold text-foreground">{p.value}</span></p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredArtists = useMemo(() => {
    if (!searchQuery) return stats.artistRankings.slice(0, 15);
    return stats.artistRankings.filter(a =>
      a.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const artistChartData = filteredArtists.map(a => ({
    name: a.name.length > 15 ? a.name.substring(0, 15) + '...' : a.name,
    fullName: a.name,
    entries: a.entryCount,
    shows: a.showCount,
    fill: ARTIST_COLORS[a.name] || '#6b7280',
  }));

  const calendarData = useMemo(() => {
    const dayMap = new Map(stats.calendarDays.map(d => [d.date, d]));
    const start = new Date('2024-08-18');
    const end = new Date('2026-02-13');
    const weeks: Array<Array<{ date: string; count: number; sentiment: number }>> = [];
    let currentWeek: Array<{ date: string; count: number; sentiment: number }> = [];

    // Pad to start of week
    const startDay = start.getDay();
    for (let i = 0; i < startDay; i++) {
      currentWeek.push({ date: '', count: 0, sentiment: 0 });
    }

    const current = new Date(start);
    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      const dayData = dayMap.get(dateStr);
      currentWeek.push({
        date: dateStr,
        count: dayData?.entryCount || 0,
        sentiment: dayData?.sentiment || 0,
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
      current.setDate(current.getDate() + 1);
    }
    if (currentWeek.length > 0) weeks.push(currentWeek);

    return weeks;
  }, []);

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
              Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">Your complete listening history at a glance</p>
          </motion.div>

          {/* Stats Row */}
          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Entries', value: stats.totalEntries, icon: BookOpen, color: '#22c55e' },
              { label: 'Artists', value: stats.uniqueArtists, icon: Music, color: '#3b82f6' },
              { label: 'Shows', value: stats.totalShows, icon: Calendar, color: '#8b5cf6' },
              { label: 'Songs', value: stats.uniqueSongs, icon: TrendingUp, color: '#f59e0b' },
              { label: 'Best Streak', value: stats.streaks.longest, icon: Flame, suffix: ' days', color: '#ef4444' },
              { label: 'Per Week', value: stats.entriesPerWeek, icon: Clock, decimals: 1, color: '#ec4899' },
            ].map(({ label, value, icon: Icon, color, suffix, decimals }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="text-center" hover>
                  <Icon className="mx-auto h-5 w-5 mb-2" style={{ color }} />
                  <AnimatedNumber
                    value={value}
                    suffix={suffix}
                    decimals={decimals}
                    className="font-[family-name:var(--font-jetbrains-mono)] text-2xl font-bold"
                    duration={1.5}
                  />
                  <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">{label}</p>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Search */}
          <div className="mb-6">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search artists..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-border bg-card pl-10 pr-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent/50"
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Artist Rankings Chart */}
            <Card className="lg:col-span-2" glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Artist Rankings</h3>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={artistChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                    <XAxis type="number" stroke="#27272a" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="entries" name="Entries" radius={[0, 4, 4, 0]}>
                      {artistChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Monthly Activity */}
            <Card glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Monthly Activity</h3>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.monthlyActivity}>
                    <defs>
                      <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="label" tick={{ fill: '#a1a1aa', fontSize: 10 }} interval={1} angle={-45} textAnchor="end" height={50} />
                    <YAxis tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="entryCount" name="Entries" stroke="#22c55e" fill="url(#colorEntries)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Sentiment Over Time */}
            <Card glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Sentiment Over Time</h3>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.sentimentOverTime.filter((_, i) => i % 3 === 0)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                    <XAxis dataKey="label" tick={{ fill: '#a1a1aa', fontSize: 10 }} interval={10} angle={-45} textAnchor="end" height={50} />
                    <YAxis domain={[0, 10]} tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="sentiment" name="Hype Level" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Listening Calendar */}
            <Card className="lg:col-span-2 overflow-x-auto" glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Listening Calendar</h3>
              <div className="flex gap-[3px] min-w-[700px]">
                {calendarData.map((week, wi) => (
                  <div key={wi} className="flex flex-col gap-[3px]">
                    {week.map((day, di) => (
                      <div
                        key={`${wi}-${di}`}
                        className="h-3 w-3 rounded-[2px] transition-colors"
                        style={{
                          backgroundColor: !day.date ? 'transparent' :
                            day.count === 0 ? '#1a1a1a' :
                            day.count === 1 ? '#22c55e30' :
                            day.count === 2 ? '#22c55e60' :
                            '#22c55e',
                        }}
                        title={day.date ? `${day.date}: ${day.count} entries` : ''}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <span>Less</span>
                {['#1a1a1a', '#22c55e30', '#22c55e60', '#22c55e'].map((color, i) => (
                  <div key={i} className="h-3 w-3 rounded-[2px]" style={{ backgroundColor: color }} />
                ))}
                <span>More</span>
              </div>
            </Card>

            {/* Top Songs */}
            <Card glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Top Songs</h3>
              <div className="space-y-2.5">
                {stats.topSongs.slice(0, 12).map((song, i) => (
                  <div key={song.song} className="flex items-center gap-2">
                    <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground w-5">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm truncate">{song.song}</span>
                        <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground ml-2">{song.count}</span>
                      </div>
                      <div className="mt-1 h-1 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500/70"
                          style={{ width: `${(song.count / stats.topSongs[0].count) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Top Transitions */}
            <Card glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Song Transitions</h3>
              <div className="space-y-2">
                {stats.topTransitions.slice(0, 10).map((t, i) => (
                  <div key={`${t.from}-${t.to}`} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                    <span className="text-sm truncate">
                      {t.from} <span className="text-amber-500 font-bold mx-1">&gt;</span> {t.to}
                    </span>
                    <Badge color="#f59e0b">{t.count}x</Badge>
                  </div>
                ))}
              </div>
            </Card>

            {/* Eras */}
            <Card className="lg:col-span-2" glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Listening Eras</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {stats.eras.map((era) => (
                  <div
                    key={era.period}
                    className="rounded-xl border border-border p-4 transition-all hover:scale-[1.02]"
                    style={{ borderColor: `${era.color}30` }}
                  >
                    <h4 className="font-[family-name:var(--font-space-grotesk)] font-semibold text-sm" style={{ color: era.color }}>
                      {era.period}
                    </h4>
                    <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{era.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {era.artists.map(a => (
                        <Badge key={a} color={ARTIST_COLORS[a] || '#6b7280'}>{a}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Top Quotes */}
            <Card className="lg:col-span-2" glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Best Reactions</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stats.topQuotes.slice(0, 12).map((quote, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-border bg-muted/30 p-3"
                  >
                    <p className="text-sm italic text-muted-foreground">&ldquo;{quote}&rdquo;</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
