'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Music, BarChart3, PlayCircle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Home', icon: Music },
  { href: '/wrapped', label: 'Wrapped', icon: PlayCircle },
  { href: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { href: '/dashboard/timeline', label: 'Timeline', icon: Clock },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold font-[family-name:var(--font-space-grotesk)]">
            <Music className="h-5 w-5 text-accent" />
            <span className="gradient-text">Wrapped</span>
          </Link>

          <div className="flex items-center gap-1">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  pathname === href
                    ? 'bg-accent/10 text-accent'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
