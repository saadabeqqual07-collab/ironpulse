// src/components/DeltaBadge.tsx
'use client';

import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

export function DeltaBadge({
  delta,
  label,
  size = 'sm',
}: {
  delta: number;
  label?: string;
  size?: 'sm' | 'md';
}) {
  const cls =
    size === 'sm'
      ? 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums'
      : 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold tabular-nums';

  if (delta > 0) {
    return (
      <span className={`${cls} bg-[#A4FF00]/15 text-[#A4FF00]`}>
        <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />+{delta} kg{label ? ` ${label}` : ''}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className={`${cls} bg-[#FA114F]/15 text-[#FA114F]`}>
        <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5]" />
        {delta} kg{label ? ` ${label}` : ''}
      </span>
    );
  }
  return (
    <span className={`${cls} bg-[#2C2C2E] text-[#8E8E93]`}>
      <Minus className="w-3.5 h-3.5 stroke-[2.5]" />0 kg{label ? ` ${label}` : ' (Maintained)'}
    </span>
  );
}