'use client';

import { Icon } from '@iconify/react';
import Image from 'next/image';
import { cn } from '@/libs/cn';
import { EStatusEffect } from '../enums/StatusEffect';

export const CARD_FRONT_CLASS = 'rounded-lg overflow-hidden backface-hidden border-4 border-vg-border shadow-(--shadow-deep) cursor-pointer';

type TCardReceiveFx = 'damage' | 'heal' | 'extra-add' | 'extra-remove';

const RECEIVE_FX_ANIMATION_CLASS: Record<TCardReceiveFx, string> = {
  damage: 'origin-bottom animate-[fxDamage_1.1s_ease_forwards,fxGlowRed_1.1s_ease_forwards]',
  heal: 'animate-[fxJumpUp_1.1s_cubic-bezier(.34,1.56,.64,1)_forwards,fxGlowGreen_1.1s_ease_forwards]',
  'extra-add': 'animate-[fxJumpUp_1.1s_cubic-bezier(.34,1.56,.64,1)_forwards,fxGlowGold_1.1s_ease_forwards]',
  'extra-remove': 'animate-[fxJumpDown_1.1s_cubic-bezier(.34,1.2,.64,1)_forwards,fxGlowGold_1.1s_ease_forwards]',
};

const RECEIVE_FX_OVERLAY_CLASS: Record<TCardReceiveFx, string> = {
  damage: 'bg-[rgba(216,64,64,.38)]',
  heal: 'bg-[rgba(122,180,110,.32)]',
  'extra-add': 'bg-[rgba(201,162,39,.3)]',
  'extra-remove': 'bg-[rgba(201,162,39,.3)]',
};

function isReceiveFx(fxType: string | undefined): fxType is TCardReceiveFx {
  return !!fxType && fxType in RECEIVE_FX_ANIMATION_CLASS;
}

export function cardFrontAnimationClass(fxType: string | undefined, isNearDeath = false) {
  if (isReceiveFx(fxType)) return RECEIVE_FX_ANIMATION_CLASS[fxType];

  if (isNearDeath) return 'animate-[dangerPulse_1.1s_ease-in-out_infinite]';

  return 'animate-[hpBreathe_3.4s_ease-in-out_infinite]';
}

export function CardReceiveFxOverlay({ fxType }: { fxType: string | undefined }) {
  if (!isReceiveFx(fxType)) return null;

  return <div className={cn('absolute inset-0 z-15 pointer-events-none animate-[fxFade_1.1s_ease_forwards]', RECEIVE_FX_OVERLAY_CLASS[fxType])} />;
}

export function CardCastFx({ color, icon }: { color: string; icon: string }) {
  return (
    <div
      className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center bg-[color:color-mix(in_srgb,var(--cast-color)_42%,transparent)] animate-[castFxFade_1.7s_ease_forwards]"
      style={{ '--cast-color': color } as React.CSSProperties}
    >
      <Icon
        icon={icon}
        className="text-[58px] text-(--cast-color) drop-shadow-[0_0_12px_var(--cast-color)] animate-[castIconPulse_1.7s_cubic-bezier(.34,1.56,.64,1)_forwards]"
      />
    </div>
  );
}

function portraitFilterClass({ isDead, trapped, asleep }: { isDead: boolean; trapped: boolean; asleep: boolean }) {
  if (asleep) return 'brightness-72';

  if (trapped) return 'brightness-45';

  if (isDead) return 'grayscale brightness-70';

  return '';
}

function portraitAnimationClass({ dizzy, trapped, enchanted }: { dizzy: boolean; trapped: boolean; enchanted: boolean }) {
  if (enchanted) return 'animate-[lsdWarp_5s_ease-in-out_infinite]';

  if (trapped) return 'animate-none';

  if (dizzy) return 'animate-[dizzyWobble_4.8s_ease-in-out_infinite]';

  return 'animate-[portraitBreathe_9s_ease-in-out_infinite]';
}

export function CardPortrait({
  imageUrl,
  name,
  isDead,
  statusEffects,
}: {
  imageUrl: string | null;
  name: string;
  isDead: boolean;
  statusEffects: EStatusEffect[];
}) {
  const has = (condition: EStatusEffect) => statusEffects.includes(condition);
  const dizzy = has(EStatusEffect.ATORDOADO);
  const trapped = has(EStatusEffect.PRESO);
  const enchanted = has(EStatusEffect.ENFEITICADO);
  const asleep = has(EStatusEffect.DORMINDO);

  return (
    <div
      className={cn(
        'absolute inset-0 overflow-hidden bg-[linear-gradient(120deg,#2c2013,#4a3418,#6b4a1f,#3a2a15)] bg-size-[250%_250%]',
        has(EStatusEffect.SANGRANDO) ? 'animate-[strobeThump_3.6s_steps(1)_infinite]' : 'animate-[softPortraitShift_10s_ease-in-out_infinite]',
      )}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={name}
          fill
          unoptimized
          sizes="220px"
          draggable={false}
          className={cn(
            'object-cover',
            portraitAnimationClass({ dizzy, trapped, enchanted }),
            trapped && 'transform-[scale(1.4)_rotate(-6deg)]',
            portraitFilterClass({ isDead, trapped, asleep }),
          )}
        />
      ) : null}
    </div>
  );
}

const BLOOD_DRIP_BASE_CLASS = 'absolute origin-top bg-[linear-gradient(to_bottom,#9c2c37,#5a1319)] [clip-path:polygon(50%_0%,61%_14%,71%_34%,77%_55%,76%_72%,66%_88%,50%_100%,34%_88%,24%_72%,23%_55%,29%_34%,39%_14%)] drop-shadow-[0_2px_2px_rgba(0,0,0,.4)]';

const BLOOD_DRIP_CLASSES = [
  'left-[9%] w-5.25 h-[26.4px] transform-[scaleY(1.4)] animate-[bloodDrip_5.2s_linear_0s_infinite_backwards]',
  'left-[39%] w-[24.5px] h-[31.2px] transform-[scaleY(1.5)] animate-[bloodDrip_5.6s_linear_3.2s_infinite_backwards]',
  'left-[74%] w-5.25 h-[28.8px] transform-[scaleY(1.6)] animate-[bloodDrip_6s_linear_4.2s_infinite_backwards]',
];

const STUN_STAR_BASE_CLASS = 'absolute top-1/2 left-1/2 text-[#d9c48f] text-[26px] drop-shadow-[0_0_6px_#d4b876] [text-shadow:0_1px_3px_rgba(0,0,0,.7)]';

const STUN_STARS = [
  { glyph: '✦', className: 'transform-[translate(-50%,-50%)_rotate(0deg)_translateX(56px)]' },
  { glyph: '✧', className: 'transform-[translate(-50%,-50%)_rotate(120deg)_translateX(56px)]' },
  { glyph: '✦', className: 'transform-[translate(-50%,-50%)_rotate(240deg)_translateX(56px)]' },
];

const GAS_BLOB_BASE_CLASS = 'absolute bottom-0 rounded-full bg-[radial-gradient(circle,rgba(140,224,110,.6),rgba(140,224,110,0)_70%)]';

const GAS_BLOB_CLASSES = [
  'left-[5%] w-22.5 h-22.5 animate-[gasRise_7s_ease-in_0s_infinite_backwards,gasGlow_2.2s_ease-in-out_0s_infinite]',
  'left-[35%] w-30 h-30 animate-[gasRise_7s_ease-in_1.7s_infinite_backwards,gasGlow_2.2s_ease-in-out_1.7s_infinite]',
  'left-[58%] w-21.25 h-21.25 animate-[gasRise_7s_ease-in_3.4s_infinite_backwards,gasGlow_2.2s_ease-in-out_3.4s_infinite]',
  'left-[18%] w-17.5 h-17.5 animate-[gasRise_7s_ease-in_5.1s_infinite_backwards,gasGlow_2.2s_ease-in-out_5.1s_infinite]',
];

const TOXIC_ICON_BASE_CLASS = 'absolute bottom-0 text-[#8fce7a] drop-shadow-[0_0_8px_rgba(140,224,110,.85)]';

const TOXIC_ICONS = [
  { icon: 'mingcute:skull-line', className: 'left-[14%] text-[58px] animate-[iconRise_7s_ease-in_.6s_infinite_backwards]' },
  { icon: 'lucide:radiation', className: 'left-[62%] text-[52px] animate-[iconRise_7s_ease-in_2.4s_infinite_backwards]' },
];

const ZZZ_BASE_CLASS = 'absolute bottom-[10%] text-[#cfc6ef] font-display font-bold [text-shadow:0_0_12px_#a89bdb,0_0_4px_#fff]';

const ZZZ_LETTERS = [
  { text: 'Zzz', className: 'left-[20%] text-[34px] animate-[zzzRise_4.5s_ease-in-out_0s_infinite_backwards]' },
  { text: 'Zz', className: 'left-[55%] text-[26px] animate-[zzzRise_4.5s_ease-in-out_1.2s_infinite_backwards]' },
  { text: 'Zzz', className: 'left-[35%] text-[44px] animate-[zzzRise_4.5s_ease-in-out_2.4s_infinite_backwards]' },
];

const FX_LAYER_CLASS = 'absolute inset-0 pointer-events-none overflow-hidden';

export function CardConditionOverlays({ statusEffects }: { statusEffects: EStatusEffect[] }) {
  const has = (condition: EStatusEffect) => statusEffects.includes(condition);

  return (
    <>
      {has(EStatusEffect.PRESO) ? <div className="absolute inset-0 z-4 pointer-events-none bg-[url('/assets/chain.png')] bg-no-repeat bg-center bg-size-[100%_100%]" /> : null}

      {has(EStatusEffect.SANGRANDO) ? (
        <div className={cn(FX_LAYER_CLASS, 'z-3')}>
          {BLOOD_DRIP_CLASSES.map((dripClass) => (
            <span
              key={dripClass}
              className={cn(BLOOD_DRIP_BASE_CLASS, dripClass)}
            />
          ))}
        </div>
      ) : null}

      {has(EStatusEffect.ATORDOADO) ? (
        <div className="absolute top-1/2 left-1/2 w-30 h-30 z-3 pointer-events-none transform-[translate(-50%,-50%)] animate-[sigilSpin_5.5s_linear_infinite]">
          {STUN_STARS.map((star) => (
            <span
              key={star.className}
              className={cn(STUN_STAR_BASE_CLASS, star.className)}
            >
              {star.glyph}
            </span>
          ))}
        </div>
      ) : null}

      {has(EStatusEffect.ENVENENADO) ? (
        <>
          <div className={cn(FX_LAYER_CLASS, 'z-2 mix-blend-screen')}>
            {GAS_BLOB_CLASSES.map((blobClass) => (
              <span
                key={blobClass}
                className={cn(GAS_BLOB_BASE_CLASS, blobClass)}
              />
            ))}
          </div>

          <div className={cn(FX_LAYER_CLASS, 'z-3')}>
            {TOXIC_ICONS.map((toxic) => (
              <Icon
                key={toxic.icon}
                icon={toxic.icon}
                className={cn(TOXIC_ICON_BASE_CLASS, toxic.className)}
              />
            ))}
          </div>
        </>
      ) : null}

      {has(EStatusEffect.DORMINDO) ? (
        <div className={cn(FX_LAYER_CLASS, 'z-3')}>
          {ZZZ_LETTERS.map((letter) => (
            <span
              key={letter.className}
              className={cn(ZZZ_BASE_CLASS, letter.className)}
            >
              {letter.text}
            </span>
          ))}
        </div>
      ) : null}

      {has(EStatusEffect.ENFEITICADO) ? (
        <div className={cn(FX_LAYER_CLASS, 'z-3 mix-blend-screen')}>
          <div className="absolute inset-[-20%] bg-[conic-gradient(from_0deg,transparent,#b592ae,transparent_35%,transparent_60%,#8a6bc9,transparent_90%)] blur-[14px] animate-[enchantSwirl_6s_linear_infinite]" />
        </div>
      ) : null}
    </>
  );
}

export function CardDangerBadge() {
  return (
    <span className="absolute inset-0 z-3 flex items-center justify-center text-[rgba(240,184,189,.5)] text-[64%] pointer-events-none animate-[dangerBadgePulse_1.1s_ease-in-out_infinite]">
      <Icon icon="mingcute:skull-line" />
    </span>
  );
}
