'use client';

import { useState } from 'react';
import { Icon } from '@iconify/react';
import type { ICharacterMaster } from '../models/Character';
import { healthColor, healthPercent } from '../models/HealthColor';
import { STATUS_EFFECT_VISUAL } from '../models/StatusEffectVisual';
import { ManaCrystals } from './ManaCrystals';
import { StatusEffectBadge } from './StatusEffectBadge';
import { CARD_FRONT_CLASS, CardCastFx, CardConditionOverlays, CardDangerBadge, CardPortrait, CardReceiveFxOverlay, cardFrontAnimationClass } from './CardEffects';
import { CHIP_CLASS } from '@/components/vilgard/Chip';
import { IconButton } from '@/components/vilgard/IconButton';
import { Switch } from '@/components/vilgard/Switch';
import { cn } from '@/libs/cn';
import { VG_GOLD, VG_MAROON_LIGHT } from '@/libs/vilgard-colors';

const TYPE_TAG_BASE_CLASS = 'text-[11px] font-semibold tracking-[.08em] uppercase px-1.5 py-px rounded-[3px] inline-flex w-fit';

const TYPE_TAG_COLOR_CLASS: Record<string, string> = {
  PC: 'bg-[rgba(201,162,39,.16)] text-vg-gold-light border border-vg-gold-dim',
  NPC: 'bg-[rgba(30,26,18,.88)] text-vg-text-dim border border-vg-border',
  Monstro: 'bg-[rgba(168,63,74,.18)] text-vg-maroon-light border border-vg-maroon-light',
};

const HOVER_ICON_BASE_CLASS = 'rounded-full shrink-0 flex items-center justify-center cursor-pointer bg-[radial-gradient(circle_at_35%_30%,color-mix(in_srgb,var(--act-color,--theme(--color-vg-gold))_30%,#241a10),rgba(10,7,4,.85))] border-2 border-[color:var(--act-color,--theme(--color-vg-gold))] text-[color:var(--act-color,--theme(--color-vg-gold-light))] shadow-[0_0_10px_color-mix(in_srgb,var(--act-color,--theme(--color-vg-gold))_45%,transparent),0_4px_10px_rgba(0,0,0,.5)] transition-[background,scale,box-shadow] duration-200 ease-[ease] hover:scale-114 hover:shadow-[0_0_18px_color-mix(in_srgb,var(--act-color,--theme(--color-vg-gold))_65%,transparent),0_4px_12px_rgba(0,0,0,.55)]';

const HOVER_ICON_CLASS = cn(HOVER_ICON_BASE_CLASS, 'w-7.5 h-7.5 text-[14px]');

const HOVER_ICON_SMALL_CLASS = cn(HOVER_ICON_BASE_CLASS, 'w-6 h-6 text-[11px]');

export interface CharacterCardFx {
  type: 'damage' | 'heal' | 'extra-add' | 'extra-remove' | 'mana-gain' | 'mana-loss' | 'cast-dano' | 'cast-cura' | 'cast-vida-extra' | 'cast-estado';
  token: number;
}

const CAST_FX_VISUAL: Partial<Record<CharacterCardFx['type'], { color: string; icon: string }>> = {
  'cast-dano': { color: VG_MAROON_LIGHT, icon: 'mingcute:sword-line' },
  'cast-cura': { color: '#7a9b5c', icon: 'mingcute:heart-line' },
  'cast-vida-extra': { color: VG_GOLD, icon: 'bx:shield-plus' },
  'cast-estado': { color: '#b592ae', icon: 'mingcute:sparkles-line' },
};

export interface CharacterCardProps {
  character: ICharacterMaster;
  fx: CharacterCardFx | null;
  onManaClick: (value: number) => void;
  onStartDano: (event: React.MouseEvent) => void;
  onStartCura: (event: React.MouseEvent) => void;
  onStartVidaExtra: (event: React.MouseEvent) => void;
  onStartEstado: (event: React.MouseEvent) => void;
  onOpenDano: () => void;
  onOpenCura: () => void;
  onOpenVidaExtra: () => void;
  onOpenMana: () => void;
  onOpenEstado: () => void;
  onOpenEdit: () => void;
  onToggleVisible: () => void;
  onRemove: () => void;
}

export function CharacterCard({
  character: c,
  fx,
  onManaClick,
  onStartDano,
  onStartCura,
  onStartVidaExtra,
  onStartEstado,
  onOpenDano,
  onOpenCura,
  onOpenVidaExtra,
  onOpenMana,
  onOpenEstado,
  onOpenEdit,
  onToggleVisible,
  onRemove,
}: CharacterCardProps) {
  const [flipped, setFlipped] = useState(false);

  const hpPct = healthPercent(c.hp_current, c.hp_max, c.extra_hp);
  const hpColor = healthColor(c.hp_current, c.hp_max, c.extra_hp);
  const manaPct = c.mana_max ? Math.round((c.mana_current / c.mana_max) * 100) : 0;
  const isNearDeath = hpPct > 0 && hpPct <= 20;
  const isDead = hpPct <= 0;

  const castFx = fx ? CAST_FX_VISUAL[fx.type] : undefined;

  return (
    <div className="absolute inset-0 perspective-[1400px]">
      <div
        className={cn(
          'relative w-full h-full transform-3d transition-transform duration-550 ease-[cubic-bezier(.16,1,.3,1)]',
          flipped && 'transform-[rotateY(180deg)]',
        )}
      >
        <div
          key={fx?.token}
          className={cn(
            CARD_FRONT_CLASS,
            'group/front absolute inset-0',
            flipped ? 'pointer-events-none' : 'pointer-events-auto',
            cardFrontAnimationClass(fx?.type, isNearDeath),
          )}
          style={{ borderColor: hpColor, '--hp-glow-a': `${hpColor}66`, '--hp-glow-b': `${hpColor}aa` } as React.CSSProperties}
          onClick={() => setFlipped(true)}
        >
          <CardPortrait
            imageUrl={c.image_url}
            name={c.name}
            isDead={isDead}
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

          {isNearDeath ? <CardDangerBadge /> : null}

          <span className={cn(TYPE_TAG_BASE_CLASS, TYPE_TAG_COLOR_CLASS[c.type], 'absolute top-2 left-2 z-2')}>
            {c.type}
          </span>

          <ManaCrystals
            current={c.mana_current}
            max={c.mana_max}
            onPipClick={onManaClick}
            className={fx?.type === 'mana-gain' ? 'drop-shadow-[0_0_8px_#7cc4ff]' : fx?.type === 'mana-loss' ? 'drop-shadow-[0_0_8px_#5a4a8a]' : ''}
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
            <span className="font-display text-[14.5px] text-vg-gold-light leading-[1.2] [text-shadow:0_2px_6px_rgba(0,0,0,.9)] block overflow-hidden text-ellipsis whitespace-nowrap max-w-full text-center pb-2.5">
              {c.name}
            </span>

            <div className="flex gap-1.5 max-h-0 opacity-0 overflow-visible pointer-events-none mt-0 pb-0 transition-[max-height_.32s_cubic-bezier(.16,1,.3,1),opacity_.22s_ease,margin-top_.32s_cubic-bezier(.16,1,.3,1),padding-bottom_.32s_cubic-bezier(.16,1,.3,1)] group-hover/front:max-h-9 group-hover/front:opacity-100 group-hover/front:pointer-events-auto group-hover/front:mt-2 group-hover/front:pb-2.5">
              <button
                type="button"
                className={cn(HOVER_ICON_CLASS, '[--act-color:--theme(--color-vg-maroon-light)]')}
                onClick={(e) => { e.stopPropagation(); onStartDano(e); }}
                title="Realizar ataque"
              >
                <Icon icon="mingcute:sword-line" />
              </button>

              <button
                type="button"
                className={cn(HOVER_ICON_CLASS, '[--act-color:#7a9b5c]')}
                onClick={(e) => { e.stopPropagation(); onStartCura(e); }}
                title="Realizar cura"
              >
                <Icon icon="mingcute:heart-line" />
              </button>

              <button
                type="button"
                className={cn(HOVER_ICON_CLASS, '[--act-color:--theme(--color-vg-gold)]')}
                onClick={(e) => { e.stopPropagation(); onStartVidaExtra(e); }}
                title="Aplicar vida extra em"
              >
                <Icon icon="bx:shield-plus" />
              </button>

              <button
                type="button"
                className={cn(HOVER_ICON_CLASS, '[--act-color:#b592ae]')}
                onClick={(e) => { e.stopPropagation(); onStartEstado(e); }}
                title="Aplicar efeito em"
              >
                <Icon icon="mingcute:sparkles-line" />
              </button>
            </div>
          </div>
        </div>

        <div
          className={cn(
            'absolute inset-0 rounded-lg overflow-hidden backface-hidden transform-[rotateY(180deg)] bg-linear-160/srgb from-vg-bg3 to-vg-bg2 border-2 border-vg-border p-2.25 flex flex-col gap-2.5 cursor-default',
            flipped ? 'pointer-events-auto' : 'pointer-events-none',
          )}
          style={{ borderColor: hpColor, boxShadow: `0 0 14px ${hpColor}66` }}
          onClick={() => setFlipped(false)}
        >
          <div className="flex items-center gap-2">
            <span className="flex-1 min-w-0 font-display text-[15px] text-vg-gold-light overflow-hidden text-ellipsis whitespace-nowrap">
              {c.name}
            </span>

            <span className={cn(TYPE_TAG_BASE_CLASS, TYPE_TAG_COLOR_CLASS[c.type])}>
              {c.type}
            </span>

            <IconButton
              icon={<Icon icon="mingcute:pencil-line" />}
              onClick={(e) => { e.stopPropagation(); onOpenEdit(); }}
              title="Editar personagem"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[12px] font-semibold tracking-[.06em] uppercase text-vg-text-dim">
                <span>
                  Vida
                </span>

                <span className="tabular-nums text-vg-text text-[13px] font-semibold">
                  {c.hp_current}/{c.hp_max}
                  {c.extra_hp > 0 ? <span className="text-vg-gold-light"> +{c.extra_hp}</span> : null}
                </span>
              </div>

              <div className="h-2.75 rounded-[5px] bg-black/40 overflow-hidden border border-vg-border">
                <div
                  className="h-full rounded-[5px] transition-[width,background] duration-300 ease-in-out"
                  style={{ width: `${hpPct}%`, background: hpColor }}
                />
              </div>
            </div>

            {c.has_mana ? (
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[12px] font-semibold tracking-[.06em] uppercase text-vg-text-dim">
                  <span>
                    Mana
                  </span>

                  <span className="tabular-nums text-vg-text text-[13px] font-semibold">
                    {c.mana_current}/{c.mana_max}
                  </span>
                </div>

                <div className="h-2.75 rounded-[5px] bg-black/40 overflow-hidden border border-vg-border">
                  <div
                    className="h-full rounded-[5px] bg-vg-mana transition-[width,background] duration-300 ease-in-out"
                    style={{ width: `${manaPct}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          <div className="text-[12px] font-semibold tracking-[.06em] uppercase text-vg-text-dim pt-0.5">
            <span>
              Condições
            </span>
          </div>

          <div className="flex flex-1 min-h-0 flex-wrap content-start gap-1.5 overflow-hidden">
            {c.status_effects.length > 0 ? (
              c.status_effects.map((effect) => {
                const visual = STATUS_EFFECT_VISUAL[effect];

                return (
                  <span
                    key={effect}
                    className={cn(CHIP_CLASS, 'text-[12.5px]')}
                    style={{ '--cond-color': visual.color } as React.CSSProperties}
                  >
                    <span>
                      {visual.label}
                    </span>
                  </span>
                );
              })
            ) : (
              <span className="text-[12.5px] font-semibold text-vg-text-dim italic">
                Nenhuma condição ativa
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-1.5 shrink-0 pt-1.25 border-t border-vg-border">
            <div
              className="flex gap-1.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className={cn(HOVER_ICON_SMALL_CLASS, '[--act-color:--theme(--color-vg-maroon-light)]')}
                onClick={onOpenDano}
                title="Realizar ataque"
              >
                <Icon icon="mingcute:sword-line" />
              </button>

              <button
                type="button"
                className={cn(HOVER_ICON_SMALL_CLASS, '[--act-color:#7a9b5c]')}
                onClick={onOpenCura}
                title="Realizar cura"
              >
                <Icon icon="mingcute:heart-line" />
              </button>

              <button
                type="button"
                className={cn(HOVER_ICON_SMALL_CLASS, '[--act-color:--theme(--color-vg-gold)]')}
                onClick={onOpenVidaExtra}
                title="Aplicar vida extra em"
              >
                <Icon icon="bx:shield-plus" />
              </button>

              {c.has_mana ? (
                <button
                  type="button"
                  className={cn(HOVER_ICON_SMALL_CLASS, '[--act-color:--theme(--color-vg-mana)]')}
                  onClick={onOpenMana}
                  title="Mana"
                >
                  <Icon icon="mingcute:drop-line" />
                </button>
              ) : null}

              <button
                type="button"
                className={cn(HOVER_ICON_SMALL_CLASS, '[--act-color:#b592ae]')}
                onClick={onOpenEstado}
                title="Aplicar efeito em"
              >
                <Icon icon="mingcute:sparkles-line" />
              </button>
            </div>

            <div onClick={(e) => e.stopPropagation()}>
              <Switch
                checked={c.visible}
                onChange={onToggleVisible}
              />
            </div>

            <IconButton
              className="text-2xl!"
              icon="🗑"
              onClick={(e) => { e.stopPropagation(); onRemove(); }}
              title="Remover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
