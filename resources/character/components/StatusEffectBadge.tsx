'use client';

import { Icon } from '@iconify/react';
import { EStatusEffect } from '../enums/StatusEffect';
import { STATUS_EFFECT_VISUAL } from '../models/StatusEffectVisual';

export function StatusEffectBadge({ effect, size = 20 }: { effect: EStatusEffect; size?: number }) {
  const visual = STATUS_EFFECT_VISUAL[effect];

  return (
    <span
      className="rounded-full flex items-center justify-center text-white bg-[color:color-mix(in_srgb,var(--cb-color)_68%,#14100a)] border-[1.5px] border-[color:color-mix(in_srgb,var(--cb-color)_85%,white_15%)] animate-[badgeGlow_1.8s_ease-in-out_infinite]"
      style={{ '--cb-color': visual.color, width: size, height: size } as React.CSSProperties}
      title={visual.label}
    >
      <Icon
        icon={visual.iconName}
        width={size * 0.6}
        height={size * 0.6}
      />
    </span>
  );
}
