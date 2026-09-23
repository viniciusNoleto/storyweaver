'use client';

import { use, useState } from 'react';
import { Icon } from '@iconify/react';
import Link from 'next/link';
import Image from 'next/image';
import { useTableStream, UseTableStreamCharacterAction } from '@/resources/table/hooks/useTableStream';
import { TableBoard } from '@/resources/character/components/TableBoard';
import { DisplayCard, DisplayCardFx } from '@/resources/character/components/DisplayCard';
import { CAST_GAP_MS, CAST_FX_DURATION_MS, RECEIVE_FX_DURATION_MS } from '@/resources/character/models/ActionTiming';
import type { ICharacterDisplay } from '@/resources/character/models/Character';

const ACTION_FX_TYPE: Partial<Record<UseTableStreamCharacterAction['action'], DisplayCardFx['type']>> = {
  damage: 'damage',
  heal: 'heal',
  'extra-add': 'extra-add',
  'extra-remove': 'extra-remove',
};

const CAST_FX_TYPE_BY_ACTION: Partial<Record<UseTableStreamCharacterAction['action'], DisplayCardFx['type']>> = {
  damage: 'cast-dano',
  heal: 'cast-cura',
  'extra-add': 'cast-vida-extra',
  'extra-remove': 'cast-vida-extra',
  estado: 'cast-estado',
};

export default function TableDisplayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [fxByCharacter, setFxByCharacter] = useState<Record<number, DisplayCardFx>>({});

  function triggerCardFx(characterId: number, type: DisplayCardFx['type'], durationMs: number) {
    const token = Math.random();

    setFxByCharacter((prev) => ({
      ...prev,
      [characterId]: { type, token },
    }));

    window.setTimeout(() => {
      setFxByCharacter((prev) => {
        if (prev[characterId]?.token !== token) return prev;

        const next = { ...prev };
        delete next[characterId];

        return next;
      });
    }, durationMs);
  }

  const { data, isError } = useTableStream(code, {
    forceDisplay: true,
    onCharacterAction: (action) => {
      const receiveFxType = ACTION_FX_TYPE[action.action];

      if (action.source_character_id != null) {
        const castFxType = CAST_FX_TYPE_BY_ACTION[action.action];

        if (castFxType) triggerCardFx(action.source_character_id, castFxType, CAST_FX_DURATION_MS);

        if (receiveFxType) {
          window.setTimeout(() => {
            triggerCardFx(action.character_id, receiveFxType, RECEIVE_FX_DURATION_MS);
          }, CAST_GAP_MS);
        }
      } else if (receiveFxType) {
        triggerCardFx(action.character_id, receiveFxType, RECEIVE_FX_DURATION_MS);
      }
    },
  });

  if (isError) {
    return (
      <div className="min-h-screen px-[5vw] py-10 relative flex flex-col">
        <p className="text-center text-vg-text-dim font-medium text-base mt-20 italic">
          Não foi possível carregar esta mesa. Verifique o código e tente novamente.
        </p>
      </div>
    );
  }

  if (!data) return null;

  const characters = data.characters as ICharacterDisplay[];
  const zones = data.zones;

  return (
    <div className="min-h-screen px-[5vw] py-10 relative flex flex-col">
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(1400px_800px_at_50%_-10%,rgba(201,162,39,.08),transparent_60%)]" />

      <div className="flex items-center gap-4 shrink-0">
        <Link
          href="/tables"
          className="cursor-pointer border-none bg-transparent p-0.5 text-base text-vg-text-faint transition-colors duration-150 ease-in-out hover:text-vg-gold-light"
        >
          <Icon icon="mingcute:arrow-left-line" />
        </Link>

        <span className="flex-1 flex items-center gap-2.5 font-display text-[26px] text-vg-gold-light px-0.5 py-1 [text-shadow:0_2px_10px_rgba(0,0,0,.5)]">
          <Image
            src="/logo.png"
            alt=""
            width={28}
            height={28}
            className="w-7 h-7 rounded-md"
          />

          {data.table.name ?? 'Mesa sem nome'}
        </span>
      </div>

      {characters.length > 0 ? (
        <TableBoard
          zones={zones}
          characters={characters}
          emptyZoneText="Nenhuma ficha aqui"
          renderCard={(character) => (
            <DisplayCard
              character={character}
              fx={fxByCharacter[character.id] ?? null}
            />
          )}
          className="mt-6! p-0! max-w-none! w-full! flex-1! min-h-0! [&_.zone-col]:border-none [&_.zone-col]:bg-transparent"
        />
      ) : (
        <p className="text-center text-vg-text-dim font-medium text-base mt-20 italic">
          Aguardando a Esperança se erguer sobre Vilgard…
        </p>
      )}
    </div>
  );
}
