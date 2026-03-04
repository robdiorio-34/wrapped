'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { PlayCircle, BarChart3, Music, BookOpen, Calendar, TrendingUp } from 'lucide-react';
import { Navbar } from '@/components/ui/Navbar';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Card } from '@/components/ui/Card';
import stats from '@/data/stats.json';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' as const } },
};

function getArtistColor(name: string): string {
  const colors: Record<string, string> = {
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
  };
  return colors[name] || '#6b7280';
}

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen">
        {/* Hero Section */}
        <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4">
          {/* Background gradient orbs */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-green-500/10 blur-[120px]" />
            <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-blue-500/10 blur-[120px]" />
            <div className="absolute top-1/2 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-500/5 blur-[120px]" />
          </div>

          <motion.div
            className="relative z-10 text-center"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={itemVariants} className="mb-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-1.5 text-sm text-muted-foreground">
                <Music className="h-3.5 w-3.5" />
                Music Listening Journal
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="mb-6 font-[family-name:var(--font-space-grotesk)] text-5xl font-bold tracking-tight sm:text-7xl md:text-8xl"
            >
              Your Year in
              <br />
              <span className="gradient-text">Sound</span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mx-auto mb-12 max-w-xl text-lg text-muted-foreground sm:text-xl"
            >
              {stats.totalEntries} journal entries. {stats.uniqueArtists} artists. {stats.daysSpan} days of discovery.
              <br />
              <span className="text-foreground">Aug 2024 — Feb 2026</span>
            </motion.p>

            {/* Teaser stats */}
            <motion.div
              variants={itemVariants}
              className="mb-12 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6"
            >
              {[
                { label: 'Entries', value: stats.totalEntries, icon: BookOpen },
                { label: 'Artists', value: stats.uniqueArtists, icon: Music },
                { label: 'Shows', value: stats.totalShows, icon: Calendar },
                { label: 'Songs', value: stats.uniqueSongs, icon: TrendingUp },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center gap-2">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <AnimatedNumber
                    value={value}
                    className="font-[family-name:var(--font-jetbrains-mono)] text-3xl font-bold sm:text-4xl"
                    duration={2.5}
                  />
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
                </div>
              ))}
            </motion.div>

            {/* CTA Buttons */}
            <motion.div variants={itemVariants} className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/wrapped"
                className="group flex items-center gap-3 rounded-full bg-accent px-8 py-4 text-lg font-semibold text-black transition-all hover:bg-accent/90 hover:scale-105 hover:shadow-lg hover:shadow-accent/20"
              >
                <PlayCircle className="h-5 w-5 transition-transform group-hover:scale-110" />
                Start Your Wrapped
              </Link>
              <Link
                href="/dashboard"
                className="flex items-center gap-3 rounded-full border border-border bg-card px-8 py-4 text-lg font-semibold transition-all hover:bg-muted hover:scale-105"
              >
                <BarChart3 className="h-5 w-5" />
                Explore Dashboard
              </Link>
            </motion.div>
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            className="absolute bottom-8 left-1/2 -translate-x-1/2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2 }}
          >
            <motion.div
              className="h-10 w-6 rounded-full border-2 border-muted-foreground/30 p-1"
            >
              <motion.div
                className="h-2 w-full rounded-full bg-muted-foreground/50"
                animate={{ y: [0, 16, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>
          </motion.div>
        </section>

        {/* Preview Section */}
        <section className="mx-auto max-w-6xl px-4 pb-24 pt-12">
          <motion.div
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {/* Top 5 Artists Preview */}
            <Card className="sm:col-span-2 lg:col-span-2" glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Top Artists</h3>
              <div className="space-y-3">
                {stats.artistRankings.slice(0, 5).map((artist, i) => (
                  <motion.div
                    key={artist.name}
                    className="flex items-center gap-3"
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <span className="font-[family-name:var(--font-jetbrains-mono)] text-sm text-muted-foreground w-6">
                      #{i + 1}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{artist.name}</span>
                        <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-muted-foreground">
                          {artist.entryCount} entries
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ backgroundColor: getArtistColor(artist.name) }}
                          initial={{ width: 0 }}
                          whileInView={{ width: `${(artist.entryCount / stats.artistRankings[0].entryCount) * 100}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </Card>

            {/* Quote Preview */}
            <Card glass>
              <h3 className="mb-4 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">Hot Takes</h3>
              <div className="space-y-3">
                {stats.topQuotes.slice(0, 4).map((quote, i) => (
                  <motion.p
                    key={i}
                    className="text-sm text-muted-foreground italic border-l-2 border-accent/30 pl-3"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.15 }}
                  >
                    &ldquo;{quote}&rdquo;
                  </motion.p>
                ))}
              </div>
            </Card>
          </motion.div>
        </section>
      </main>
    </>
  );
}
