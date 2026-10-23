'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import { IconButton } from '@/components/vilgard/IconButton';
import { pickRandomFantasyName } from '../data/FantasyNames';

export function RandomNameButton({ onPick }: { onPick: (name: string) => void }) {
  const [opened, setOpened] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!opened) return;

    function handleClickOutside(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpened(false);
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [opened]);

  function pick(gender: 'male' | 'female') {
    onPick(pickRandomFantasyName(gender));
    setOpened(false);
  }

  return (
    // preventDefault no mousedown impede que o botão tire o foco do campo de nome: sem o
    // blur, a validação não mostra o erro de "campo vazio", que empurrava o botão para baixo
    // antes do mouseup e fazia o primeiro clique se perder.
    <div
      ref={wrapperRef}
      className="relative shrink-0"
      onMouseDown={(event) => event.preventDefault()}
    >
      <IconButton
        icon={<Icon icon="mingcute:shuffle-line" />}
        title="Gerar nome aleatório"
        onClick={() => setOpened((v) => !v)}
      />

      {opened ? (
        <div className="absolute right-0 top-[calc(100%+6px)] z-10 flex gap-1.5 p-1.5 rounded-[5px] border border-vg-border bg-[#1c1712] shadow-[0_6px_18px_rgba(0,0,0,.5)] animate-fade-in">
          <button
            type="button"
            title="Nome masculino"
            className="flex items-center justify-center w-8 h-8 rounded-[3px] border border-vg-border bg-[rgba(0,0,0,.3)] text-vg-text-dim text-base cursor-pointer transition-colors duration-150 ease-in-out hover:border-vg-gold-dim hover:text-vg-gold-light"
            onClick={() => pick('male')}
          >
            <Icon icon="mingcute:male-line" />
          </button>

          <button
            type="button"
            title="Nome feminino"
            className="flex items-center justify-center w-8 h-8 rounded-[3px] border border-vg-border bg-[rgba(0,0,0,.3)] text-vg-text-dim text-base cursor-pointer transition-colors duration-150 ease-in-out hover:border-vg-gold-dim hover:text-vg-gold-light"
            onClick={() => pick('female')}
          >
            <Icon icon="mingcute:female-line" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
