'use client';

import { cn } from '@/src/libs/cn';
import { useEffect, useRef, useState } from 'react';

type TCrystalTransition = 'shatter' | 'reassemble';

const CRYSTAL_IMAGE_CLASS = "absolute bg-[url('/assets/mana_crystal.png')] bg-center bg-contain bg-no-repeat";

const SHARDS = [
  { vector: '[--sx:-14px] [--sy:-17px] [--sr:-40deg]', shatter: 'animate-[shardOut_.55s_ease-out_0s_forwards]', reassemble: 'animate-[shardIn_.55s_ease-in_0s_forwards]' },
  { vector: '[--sx:13px] [--sy:-19px] [--sr:35deg]', shatter: 'animate-[shardOut_.55s_ease-out_.02s_forwards]', reassemble: 'animate-[shardIn_.55s_ease-in_.02s_forwards]' },
  { vector: '[--sx:-17px] [--sy:12px] [--sr:-25deg]', shatter: 'animate-[shardOut_.55s_ease-out_.04s_forwards]', reassemble: 'animate-[shardIn_.55s_ease-in_.04s_forwards]' },
  { vector: '[--sx:17px] [--sy:13px] [--sr:50deg]', shatter: 'animate-[shardOut_.55s_ease-out_.01s_forwards]', reassemble: 'animate-[shardIn_.55s_ease-in_.01s_forwards]' },
  { vector: '[--sx:0px] [--sy:-22px] [--sr:10deg]', shatter: 'animate-[shardOut_.55s_ease-out_.03s_forwards]', reassemble: 'animate-[shardIn_.55s_ease-in_.03s_forwards]' },
];

function crystalGemAnimationClass(transition: TCrystalTransition | undefined) {
  if (transition === 'shatter') return 'animate-[crystalShatterCore_.5s_ease-out_forwards]';

  if (transition === 'reassemble') return 'animate-[crystalReassembleCore_.2s_cubic-bezier(.2,1.4,.4,1)_.4s_forwards]';

  return '';
}

export function ManaCrystals({
  current,
  max,
  onPipClick,
  className = '',
}: {
  current: number;
  max: number;
  onPipClick?: (value: number) => void;
  className?: string;
}) {
  const count = max > 0 ? Math.min(8, max) : 0;
  const prevCurrentRef = useRef(current);
  const [transitions, setTransitions] = useState<Record<number, TCrystalTransition>>({});

  useEffect(() => {
    const prev = prevCurrentRef.current;

    if (prev === current) return;

    const next: Record<number, TCrystalTransition> = {};

    if (current < prev) {
      for (let i = current; i < prev; i++) next[i] = 'shatter';
    } else {
      for (let i = prev; i < current; i++) next[i] = 'reassemble';
    }

    prevCurrentRef.current = current;
    setTransitions(next);

    const timeout = setTimeout(() => setTransitions({}), 650);

    return () => clearTimeout(timeout);
  }, [current]);

  if (count === 0) return null;

  return (
    <div className={`absolute top-2 right-2 z-10 flex flex-col gap-1.75 items-end ${className}`}>
      {Array.from({ length: count }, (_, i) => {
        const filled = i < current;
        const n = i + 1;
        const transition = transitions[i];

        return (
          <span
            key={i}
            className="group/crystal relative w-5 h-5 cursor-pointer"
            onClick={onPipClick ? (event) => {
              event.stopPropagation();
              onPipClick(filled ? n - 1 : n);
            } : undefined}
          >
            <span
              className={cn(
                'absolute inset-0 transition-transform duration-150 ease-[ease] group-hover/crystal:[animation-play-state:paused] group-hover/crystal:transform-[scale(1.18)]',
                filled && 'animate-[crystalGleam_2.2s_ease-in-out_var(--delay,0s)_infinite]',
              )}
              style={{ '--delay': `${i * 0.18}s` } as React.CSSProperties}
            >
              <span className={cn(CRYSTAL_IMAGE_CLASS, 'inset-0 grayscale brightness-45 opacity-55')} />

              <span
                className={cn(
                  CRYSTAL_IMAGE_CLASS,
                  'inset-0 drop-shadow-[0_0_4px_rgba(74,140,199,.85)] transition-opacity duration-200 ease-[ease]',
                  filled ? 'opacity-100' : 'opacity-0',
                  crystalGemAnimationClass(transition),
                )}
              />

              {transition ? (
                <span className="absolute inset-0 pointer-events-none">
                  {SHARDS.map((shard) => (
                    <i
                      key={shard.vector}
                      className={cn(
                        CRYSTAL_IMAGE_CLASS,
                        'top-[30%] left-[30%] w-2.25 h-2.25 opacity-0',
                        shard.vector,
                        shard[transition],
                      )}
                    />
                  ))}
                </span>
              ) : null}
            </span>
          </span>
        );
      })}
    </div>
  );
}
