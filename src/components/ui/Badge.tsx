import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  className?: string;
  color?: string;
}

export function Badge({ children, className, color }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium',
        'border border-border bg-muted text-muted-foreground',
        className
      )}
      style={color ? { borderColor: `${color}40`, color, background: `${color}10` } : undefined}
    >
      {children}
    </span>
  );
}
