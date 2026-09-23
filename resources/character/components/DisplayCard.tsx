'use client';

import { ManaCrystals } from './ManaCrystals';
import { StatusEffectBadge } from './StatusEffectBadge';
import { CARD_FRONT_CLASS, CardCastFx, CardConditionOverlays, CardPortrait, CardReceiveFxOverlay, cardFrontAnimationClass } from './CardEffects';
import type { ICharacterDisplay } from '../models/Character';
import { cn } from '@/libs/cn';
import { VG_GOLD, VG_MAROON_LIGHT } from '@/libs/vilgard-colors';

const TYPE_TAG_BASE_CLASS = 'text-[11px] font-semibold tracking-[.08em] uppercase px-1.5 py-px rounded-[3px] inline-flex w-fit';

const TYPE_TAG_COLOR_CLASS: Record<string, string> = {
  PC: 'bg-[rgba(201,162,39,.16)] text-vg-gold-light border border-vg-gold-dim',
  NPC: 'bg-[rgba(30,26,18,.88)] text-vg-text-dim border border-vg-border',
  Monstro: 'bg-[rgba(168,63,74,.18)] text-vg-maroon-light border border-vg-maroon-light',
};

export interface DisplayCardFx {
  type: 'damage' | 'heal' | 'extra-add' | 'extra-remove' | 'cast-dano' | 'cast-cura' | 'cast-vida-extra' | 'cast-estado';
  token: number;
}

const CAST_FX_VISUAL: Partial<Record<DisplayCardFx['type'], { color: string; icon: string }>> = {
  'cast-dano': { color: VG_MAROON_LIGHT, icon: 'mingcute:sword-line' },
  'cast-cura': { color: '#7a9b5c', icon: 'mingcute:heart-line' },
  'cast-vida-extra': { color: VG_GOLD, icon: 'bx:shield-plus' },
  'cast-estado': { color: '#b592ae', icon: 'mingcute:sparkles-line' },
};

export function DisplayCard({ character: c, fx = null }: { character: ICharacterDisplay; fx?: DisplayCardFx | null }) {
  const castFx = fx ? CAST_FX_VISUAL[fx.type] : undefined;

  return (
    <div
      key={fx?.token}
      className={cn(CARD_FRONT_CLASS, 'relative w-55 h-78.75', cardFrontAnimationClass(fx?.type))}
      style={{ borderColor: c.hp_color, boxShadow: `0 0 0 1px rgba(0,0,0,.4), 0 12px 26px rgba(0,0,0,.5), 0 0 18px ${c.hp_color}55` }}
    >
      <CardPortrait
        imageUrl={c.image_url}
        name={c.name}
        isDead={c.is_defeated}
        statusEffects={c.status_effects}
      />

      <CardConditionOverlays statusEffects={c.status_effects} />

      <CardReceiveFxOverlay fxType={fx?.type} />

      {castFx ? (
        <CardCastFx
          color={castFx.color}
          icon={castFx.icon}
        />
      ) : null}

      <span className={cn(TYPE_TAG_BASE_CLASS, TYPE_TAG_COLOR_CLASS[c.type], 'absolute top-2 left-2 z-2')}>
        {c.type}
      </span>

      <ManaCrystals
        current={c.mana_current}
        max={c.mana_max}
      />

      {c.status_effects.length > 0 ? (
        <div className="absolute top-8.5 left-2 z-3 flex flex-col gap-1.5 pointer-events-none">
          {c.status_effects.map((effect) => (
            <StatusEffectBadge
              key={effect}
              effect={effect}
              size={23}
            />
          ))}
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 z-6 flex flex-col items-center pt-2.5 px-2.5 bg-[linear-gradient(to_top,rgba(10,7,4,.96)_40%,rgba(10,7,4,.65)_72%,transparent)] overflow-visible">
        <span>
          {c.name}
        </span>
      </div>
    </div>
  );
}
