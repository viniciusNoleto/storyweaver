'use client';

import { cn } from '@/libs/cn';

export const CHIP_CLASS = 'inline-flex items-center gap-1.25 rounded-xl py-1 pl-1.75 pr-2.25 font-semibold border border-[color:color-mix(in_srgb,var(--cond-color,--theme(--color-vg-gold))_55%,--theme(--color-vg-border))] text-[color:color-mix(in_srgb,var(--cond-color,--theme(--color-vg-gold-light))_75%,--theme(--color-vg-text))] bg-[color:color-mix(in_srgb,var(--cond-color,--theme(--color-vg-gold))_16%,rgba(0,0,0,.2))] [&_i]:text-[color:var(--cond-color,--theme(--color-vg-gold))] [&_svg]:text-[color:var(--cond-color,--theme(--color-vg-gold))]';

export function Chip({
  color,
  icon,
  children,
  onRemove,
}: {
  color?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  onRemove?: () => void;
}) {
  return (
    <span
      className={cn(CHIP_CLASS, 'text-[11.5px]')}
      style={color ? ({ '--cond-color': color } as React.CSSProperties) : undefined}
    >
      {icon}

      <span>
        {children}
      </span>

      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="cursor-pointer border-none bg-transparent p-0 text-xs leading-none text-inherit opacity-60 hover:text-vg-maroon-light hover:opacity-100"
        >
          ✕
        </button>
      ) : null}
    </span>
  );
}
