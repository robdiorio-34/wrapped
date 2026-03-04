'use client';

import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  glass?: boolean;
  glow?: boolean;
  glowColor?: string;
  hover?: boolean;
}

export function Card({ children, className, glass, glow, glowColor, hover = false }: CardProps) {
  return (
    <motion.div
      className={cn(
        'rounded-2xl border border-border p-6',
        glass ? 'glass' : 'bg-card',
        glow && 'glow-green',
        hover && 'transition-all duration-300 hover:border-accent/30 hover:scale-[1.02]',
        className
      )}
      style={glowColor ? { boxShadow: `0 0 20px ${glowColor}20, 0 0 60px ${glowColor}08` } : undefined}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
    >
      {children}
    </motion.div>
  );
}
