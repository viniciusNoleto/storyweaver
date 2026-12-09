'use client';

import { useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import type { ITableZone } from '@/resources/table/models/TableZone';
import { cn } from '@/libs/cn';

export interface ITableBoardCharacter {
  id: number;
  zone_id: number;
}

export interface TableBoardProps<TChar extends ITableBoardCharacter> {
  zones: ITableZone[];
  characters: TChar[];
  renderCard: (character: TChar) => React.ReactNode;
  renderZoneExtra?: (zone: ITableZone, index: number) => React.ReactNode;
  trailing?: React.ReactNode;
  emptyZoneText?: string;
  onDropCharacter?: (characterId: number, zoneId: number) => void;
  className?: string;
}

export function TableBoard<TChar extends ITableBoardCharacter>({
  zones,
  characters,
  renderCard,
  renderZoneExtra,
  trailing,
  emptyZoneText,
  onDropCharacter,
  className = '',
}: TableBoardProps<TChar>) {
  const [dragId, setDragId] = useState<number | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const draggingIdRef = useRef<number | null>(null);

  function suppressNextClick() {
    function blocker(event: MouseEvent) {
      event.stopPropagation();
      event.preventDefault();
      window.removeEventListener('click', blocker, true);
    }

    window.addEventListener('click', blocker, true);
    setTimeout(() => window.removeEventListener('click', blocker, true), 400);
  }

  function beginDrag(character: TChar, startEvent: { clientX: number; clientY: number }) {
    draggingIdRef.current = character.id;
    setDragId(character.id);
    setPointer({ x: startEvent.clientX, y: startEvent.clientY });

    let moved = false;

    function onMoveHandler(ev: PointerEvent) {
      moved = true;
      setPointer({ x: ev.clientX, y: ev.clientY });
    }

    function finishDrag(shouldDrop: boolean, ev: PointerEvent) {
      window.removeEventListener('pointermove', onMoveHandler);
      window.removeEventListener('pointerup', onUpHandler);
      window.removeEventListener('pointercancel', onCancelHandler);

      const characterId = draggingIdRef.current;

      draggingIdRef.current = null;
      setDragId(null);
      setPointer(null);

      if (!shouldDrop || characterId === null) return;

      const zoneTarget = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-zone-id]');
      const zoneIdAttr = zoneTarget?.getAttribute('data-zone-id');

      if (!zoneIdAttr) return; // soltou fora de qualquer zona — mantém no lugar

      if (moved) suppressNextClick();

      onDropCharacter?.(characterId, Number(zoneIdAttr));
    }

    function onUpHandler(ev: PointerEvent) {
      finishDrag(true, ev);
    }

    function onCancelHandler(ev: PointerEvent) {
      finishDrag(false, ev);
    }

    window.addEventListener('pointermove', onMoveHandler);
    window.addEventListener('pointerup', onUpHandler);
    window.addEventListener('pointercancel', onCancelHandler);
  }

  function onShellPointerDown(character: TChar, event: React.PointerEvent) {
    if (!onDropCharacter) return;

    const target = event.target as HTMLElement;

    if (target.closest('button, input, label, .move-handle')) return;

    const startX = event.clientX;
    const startY = event.clientY;
    let started = false;

    function startNow(point: { clientX: number; clientY: number }) {
      if (started) return;

      started = true;
      cleanup();
      beginDrag(character, point);
    }

    const timer = window.setTimeout(() => startNow({ clientX: startX, clientY: startY }), 130);

    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointermove', onMove);
    }

    function onUp() {
      cleanup();
    }

    function onMove(ev: PointerEvent) {
      if (Math.abs(ev.clientX - startX) > 6 || Math.abs(ev.clientY - startY) > 6) startNow(ev);
    }

    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointermove', onMove);
  }

  const draggingCharacter = dragId !== null ? characters.find((c) => c.id === dragId) : undefined;

  return (
    <div className={cn('max-w-350 min-h-[calc(100dvh-68px)] mx-auto px-7 pt-6 pb-15 relative flex gap-3.5 items-stretch', className)}>
      {zones.map((zone, index) => {
        const zoneCharacters = characters.filter((c) => c.zone_id === zone.id);
        const isEmpty = zoneCharacters.length === 0;

        return (
          <div
            key={zone.id}
            data-zone-id={zone.id}
            className="zone-col relative flex-1 min-w-0 flex flex-col rounded-[10px] border border-dashed border-vg-border bg-[rgba(0,0,0,.12)]"
          >
            {renderZoneExtra ? (
              <div className="absolute top-2 right-2 z-2">
                {renderZoneExtra(zone, index)}
              </div>
            ) : null}

            <div className="flex-1 flex flex-wrap content-center items-center justify-center gap-4 p-4 min-h-0">
              {isEmpty && emptyZoneText ? (
                <span className="text-vg-text-dim font-medium text-center">
                  {emptyZoneText}
                </span>
              ) : (
                zoneCharacters.map((character) => (
                  <div
                    key={character.id}
                    data-character-id={character.id}
                    className={cn(
                      'group relative w-55 h-78.75 transition-opacity duration-280 ease-in-out hover:z-2',
                      onDropCharacter ? 'cursor-pointer' : 'cursor-default',
                      dragId === character.id && 'z-20 opacity-35 cursor-grabbing transition-none!',
                    )}
                    onPointerDown={(event) => onShellPointerDown(character, event)}
                  >
                    {onDropCharacter ? (
                      <button
                        type="button"
                        className="move-handle absolute -top-2.5 left-1/2 -translate-x-1/2 z-6 w-6.5 h-6.5 rounded-full border border-vg-border bg-vg-bg2 text-vg-text-dim flex items-center justify-center cursor-grab opacity-0 pointer-events-none transition-opacity duration-180 ease-in-out group-hover:opacity-100 group-hover:pointer-events-auto"
                        onPointerDown={(event) => { event.stopPropagation(); beginDrag(character, event); }}
                        title="Mover"
                      >
                        <Icon icon="mingcute:move-line" />
                      </button>
                    ) : null}

                    {renderCard(character)}
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })}

      {trailing ? (
        <div className="flex items-stretch">
          {trailing}
        </div>
      ) : null}

      {draggingCharacter && pointer ? (
        <div
          className="fixed z-1000 pointer-events-none -translate-x-1/2 -translate-y-1/2 **:pointer-events-none! w-55 h-78.75"
          style={{ left: pointer.x, top: pointer.y }}
        >
          {renderCard(draggingCharacter)}
        </div>
      ) : null}
    </div>
  );
}
