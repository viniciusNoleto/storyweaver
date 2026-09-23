'use client';

import { useEffect, useRef } from 'react';
import { Icon } from '@iconify/react';
import { VG_GOLD, VG_MAROON_LIGHT } from '@/libs/vilgard-colors';

export type TTargetingKind = 'dano' | 'cura' | 'vida-extra' | 'estado';

export interface ITargetingState {
  kind: TTargetingKind;
  sourceId: number;
  initialPointer: { x: number; y: number };
}

export const TARGETING_VISUAL: Record<TTargetingKind, { color: string; icon: string }> = {
  dano: { color: VG_MAROON_LIGHT, icon: 'mingcute:sword-line' },
  cura: { color: '#7a9b5c', icon: 'mingcute:heart-line' },
  'vida-extra': { color: VG_GOLD, icon: 'bx:shield-plus' },
  estado: { color: '#b592ae', icon: 'mingcute:sparkles-line' },
};

export interface TargetingCursorProps {
  targeting: ITargetingState | null;
  onPick: (targetCharacterId: number) => void;
  onCancel: () => void;
}

export function TargetingCursor({ targeting, onPick, onCancel }: TargetingCursorProps) {
  const lineRef = useRef<SVGLineElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!targeting) return;

    const activeTargeting = targeting;
    const sourceEl = document.querySelector(`[data-character-id="${activeTargeting.sourceId}"]`);
    const rect = sourceEl?.getBoundingClientRect();
    const origin = rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null;

    function movePointer(x: number, y: number) {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${x}px`;
        cursorRef.current.style.top = `${y}px`;
      }

      if (lineRef.current) {
        lineRef.current.setAttribute('x2', String(x));
        lineRef.current.setAttribute('y2', String(y));
      }
    }

    if (lineRef.current && origin) {
      lineRef.current.setAttribute('x1', String(origin.x));
      lineRef.current.setAttribute('y1', String(origin.y));
    }

    movePointer(activeTargeting.initialPointer.x, activeTargeting.initialPointer.y);

    function onPointerMove(event: PointerEvent) {
      movePointer(event.clientX, event.clientY);
    }

    function onContextMenu(event: MouseEvent) {
      event.preventDefault();
      onCancel();
    }

    function onClickCapture(event: MouseEvent) {
      const cardEl = (event.target as HTMLElement).closest?.('[data-character-id]');

      if (!cardEl) return; // clique fora de qualquer carta: mantém o modo ativo

      const targetId = Number(cardEl.getAttribute('data-character-id'));

      event.preventDefault();
      event.stopPropagation();

      if (targetId === activeTargeting.sourceId) {
        onCancel();
        return;
      }

      onPick(targetId);
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('click', onClickCapture, true);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('click', onClickCapture, true);
    };
  }, [targeting, onPick, onCancel]);

  if (!targeting) return null;

  const visual = TARGETING_VISUAL[targeting.kind];

  return (
    <div className="fixed inset-0 z-2000 pointer-events-none">
      <svg className="fixed inset-0 w-full h-full">
        <line
          ref={lineRef}
          x1={targeting.initialPointer.x}
          y1={targeting.initialPointer.y}
          x2={targeting.initialPointer.x}
          y2={targeting.initialPointer.y}
          stroke={visual.color}
          strokeWidth={2}
          strokeDasharray="8 6"
        />
      </svg>

      <div
        ref={cursorRef}
        className="fixed w-11.5 h-11.5 -ml-5.75 -mt-5.75 rounded-full flex items-center justify-center text-xl animate-targeting-spin border-2 border-dashed border-[color:var(--tgt-color,--theme(--color-vg-gold))] text-[color:var(--tgt-color,--theme(--color-vg-gold))] bg-[color:color-mix(in_srgb,var(--tgt-color,--theme(--color-vg-gold))_18%,rgba(10,7,4,.55))] shadow-[0_0_14px_color-mix(in_srgb,var(--tgt-color,--theme(--color-vg-gold))_55%,transparent)]"
        style={{ left: targeting.initialPointer.x, top: targeting.initialPointer.y, '--tgt-color': visual.color } as React.CSSProperties}
      >
        <Icon icon={visual.icon} />
      </div>
    </div>
  );
}
