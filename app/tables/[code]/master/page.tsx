'use client';

import { use, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@iconify/react';
import Link from 'next/link';
import Image from 'next/image';
import { useTableStream, UseTableStreamCharacterAction } from '@/resources/table/hooks/useTableStream';
import { TableBoard } from '@/resources/character/components/TableBoard';
import { CharacterCard, CharacterCardFx } from '@/resources/character/components/CharacterCard';
import { ActionModals, ActionModalKind } from '@/resources/character/components/ActionModals';
import { TargetingCursor, ITargetingState, TTargetingKind } from '@/resources/character/components/TargetingCursor';
import { CAST_GAP_MS, CAST_FX_DURATION_MS, RECEIVE_FX_DURATION_MS } from '@/resources/character/models/ActionTiming';
import { CharacterEditModal } from '@/resources/character/components/CharacterEditModal';
import { CreateCharacterModal } from '@/resources/character/components/CreateCharacterModal';
import { AddCharacterMenu } from '@/resources/character/components/AddCharacterMenu';
import { CharacterTemplatePicker } from '@/resources/character/components/CharacterTemplatePicker';
import { CreateNpcModal } from '@/resources/character/components/CreateNpcModal';
import { SaveCharacterTemplatePrompt, SaveCharacterTemplateCandidate } from '@/resources/character/components/SaveCharacterTemplatePrompt';
import { updateCharacterService } from '@/resources/character/services/updateCharacter';
import { deleteCharacterService } from '@/resources/character/services/deleteCharacter';
import { applyCharacterActionService } from '@/resources/character/services/applyCharacterAction';
import { createZoneService } from '@/resources/table/services/createZone';
import { deleteZoneService } from '@/resources/table/services/deleteZone';
import { GET_TABLE_KEY } from '@/resources/table/services/getTable';
import { getCachedMasterCharacter, setCachedMasterCharacter } from '@/resources/table/hooks/tableSnapshotCache';
import { useSerialQueue } from '@/utils/hooks';
import { ECharacterKind } from '@/resources/character/enums/CharacterKind';
import type { ICharacterMaster } from '@/resources/character/models/Character';
import { FormButton } from '@/components/form/Button';
import { IconButton } from '@/components/vilgard/IconButton';
import { FormModal } from '@/components/form/Modal';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';

const MAX_ZONES_PER_TABLE = 6;

const ACTION_FX_TYPE: Partial<Record<UseTableStreamCharacterAction['action'], CharacterCardFx['type']>> = {
  damage: 'damage',
  heal: 'heal',
  'extra-add': 'extra-add',
  'extra-remove': 'extra-remove',
  'mana-spend': 'mana-loss',
  'mana-restore': 'mana-gain',
};

const CAST_FX_TYPE_BY_ACTION: Partial<Record<UseTableStreamCharacterAction['action'], CharacterCardFx['type']>> = {
  damage: 'cast-dano',
  heal: 'cast-cura',
  'extra-add': 'cast-vida-extra',
  'extra-remove': 'cast-vida-extra',
  estado: 'cast-estado',
};

export default function TableMasterPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const queryClient = useQueryClient();

  const [createCharacterOpen, setCreateCharacterOpen] = useState(false);
  const [npcModalOpen, setNpcModalOpen] = useState(false);
  const [pickerKind, setPickerKind] = useState<`${ECharacterKind}` | null>(null);
  const [saveCandidate, setSaveCandidate] = useState<SaveCharacterTemplateCandidate | null>(null);
  const [actionState, setActionState] = useState<{ kind: ActionModalKind; characterId: number | null }>({ kind: null, characterId: null });
  const [targeting, setTargeting] = useState<ITargetingState | null>(null);
  const [pendingSource, setPendingSource] = useState<{ sourceId: number; kind: TTargetingKind } | null>(null);
  const [editCharacterId, setEditCharacterId] = useState<number | null>(null);
  const [fxByCharacter, setFxByCharacter] = useState<Record<number, CharacterCardFx>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingZoneId, setDeletingZoneId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function afterCreatedNew(kind: `${ECharacterKind}`, character: ICharacterMaster) {
    setCreateCharacterOpen(false);
    setNpcModalOpen(false);
    setSaveCandidate({
      kind,
      name: character.name,
      image_url: character.image_url,
      hp_max: character.hp_max,
      has_mana: character.has_mana,
      mana_max: character.mana_max,
    });
  }

  function triggerCardFx(characterId: number, type: CharacterCardFx['type'], durationMs: number) {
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

  function startTargeting(kind: TTargetingKind, sourceId: number, event: React.MouseEvent) {
    setTargeting({ kind, sourceId, initialPointer: { x: event.clientX, y: event.clientY } });
  }

  function handleTargetPick(targetCharacterId: number) {
    if (!targeting) return;

    setPendingSource({ sourceId: targeting.sourceId, kind: targeting.kind });
    setActionState({ kind: targeting.kind, characterId: targetCharacterId });
    setTargeting(null);
  }

  function openSelfAction(kind: TTargetingKind, characterId: number) {
    setPendingSource(null);
    setActionState({ kind, characterId });
  }

  const { data, isError, refetch } = useTableStream(code, {
    onCharacterAction: (action: UseTableStreamCharacterAction) => {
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

  function handleMutationError(err: any, fallback: string) {
    setError(err?.data?.message?.['pt-br'] ?? fallback);
  }

  const moveMutation = useMutation({
    mutationFn: ({ id, zoneId }: { id: number; zoneId: number }) => updateCharacterService({ code, characterId: id, body: { zone_id: zoneId } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GET_TABLE_KEY(code) }),
    onError: (err: any) => handleMutationError(err, 'Não foi possível mover o personagem.'),
  });

  const createZoneMutation = useMutation({
    mutationFn: () => createZoneService({ code }),
    onSuccess: () => refetch(),
    onError: (err: any) => handleMutationError(err, 'Não foi possível criar a divisão.'),
  });

  const deleteZoneMutation = useMutation({
    mutationFn: (zoneId: number) => deleteZoneService({ code, zoneId }),
    onSuccess: () => {
      setDeletingZoneId(null);

      return refetch();
    },
    onError: (err: any) => {
      handleMutationError(err, 'Não foi possível excluir a divisão.');
      setDeletingZoneId(null);
    },
  });

  const manaQueue = useSerialQueue();

  // O clique no cristal define um valor absoluto, mas a API recebe um delta. As requisições
  // vão em fila e cada delta é calculado a partir do resultado da anterior (via cache),
  // não do valor renderizado — que fica desatualizado até o refetch.
  const manaMutation = useMutation({
    mutationFn: ({ id, value, currentMana }: { id: number; value: number; currentMana: number }) => manaQueue(async () => {
      const delta = value - (getCachedMasterCharacter(queryClient, code, id)?.mana_current ?? currentMana);

      if (delta === 0) return null;

      const res = await applyCharacterActionService({ code, characterId: id, body: { type: delta > 0 ? 'mana-restore' : 'mana-spend', amount: Math.abs(delta) } });

      setCachedMasterCharacter(queryClient, code, res.data);

      return res;
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GET_TABLE_KEY(code) }),
    onError: (err: any) => handleMutationError(err, 'Não foi possível atualizar a mana.'),
  });

  const visibleMutation = useMutation({
    mutationFn: ({ id, visible }: { id: number; visible: boolean }) => updateCharacterService({ code, characterId: id, body: { visible } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GET_TABLE_KEY(code) }),
    onError: (err: any) => handleMutationError(err, 'Não foi possível atualizar a visibilidade.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCharacterService({ code, characterId: id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GET_TABLE_KEY(code) });
      setConfirmDeleteId(null);
    },
    onError: (err: any) => {
      handleMutationError(err, 'Não foi possível remover o personagem.');
      setConfirmDeleteId(null);
    },
  });

  if (isError) {
    return (
      <div className="relative min-h-screen before:content-[''] before:fixed before:inset-0 before:-z-10 before:[background:linear-gradient(rgba(10,7,4,.78),rgba(10,7,4,.85)),url('/assets/table-bg.png')] before:bg-cover before:bg-center before:blur-[6px] before:scale-105">
        <p
          className="p-10 text-center"
        >
          Não foi possível carregar esta mesa. Verifique o código e tente novamente.
        </p>
      </div>
    );
  }

  if (!data) return null;

  const characters = data.characters as ICharacterMaster[];
  const zones = data.zones;
  const activeCharacter = characters.find((c) => c.id === actionState.characterId) ?? null;
  const editCharacter = characters.find((c) => c.id === editCharacterId) ?? null;
  const deletingZone = deletingZoneId !== null ? zones.find((zone) => zone.id === deletingZoneId) ?? null : null;

  return (
    <div className="relative min-h-screen before:content-[''] before:fixed before:inset-0 before:-z-10 before:[background:linear-gradient(rgba(10,7,4,.78),rgba(10,7,4,.85)),url('/assets/table-bg.png')] before:bg-cover before:bg-center before:blur-[6px] before:scale-105">
      <header className="flex items-center justify-between gap-4 px-7 py-4 border-b border-vg-border bg-linear-to-b from-black/30 to-transparent sticky top-0 z-5 backdrop-blur-[6px]">
        <Link
          href="/tables"
          className="cursor-pointer border-none bg-transparent p-0.5 text-base text-vg-text-faint transition-colors duration-150 ease-in-out hover:text-vg-gold-light"
        >
          <Icon icon="mingcute:arrow-left-line" />
        </Link>

        <span
          className="flex-1 flex items-center gap-2.5 font-display text-[26px] text-vg-gold-light px-0.5 py-1 [text-shadow:0_2px_10px_rgba(0,0,0,.5)]"
        >
          <Image
            src="/logo.png"
            alt=""
            width={28}
            height={28}
            className="w-7 h-7 rounded-md"
          />

          {data.table.name ?? 'Mesa sem nome'}
        </span>

        <div
          className="flex gap-2.5"
        >
          <a
            className="font-display text-[12.5px] tracking-[.06em] px-4 py-2.25 rounded-[3px] cursor-pointer transition-all duration-200 ease-in-out inline-flex items-center justify-center gap-1.75 border border-vg-border text-vg-text-dim hover:border-vg-gold-dim hover:text-vg-gold-light"
            href={`/tables/${code}/display`}
            target="_blank"
            rel="noreferrer"
          >
            <Icon icon="mingcute:monitor-line" />

            Abrir telão
          </a>

          <AddCharacterMenu
            onCreateNew={(kind) => (kind === ECharacterKind.NPC ? setNpcModalOpen(true) : setCreateCharacterOpen(true))}
            onUseSaved={(kind) => setPickerKind(kind)}
          />
        </div>
      </header>

      {error ? (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      <TableBoard
        zones={zones}
        characters={characters}
        onDropCharacter={(id, zoneId) => moveMutation.mutate({ id, zoneId })}
        emptyZoneText="Nenhuma ficha aqui"
        renderZoneExtra={(zone) => (
          zones.length > 1 ? (
            <IconButton
              icon={<Icon icon="bx:trash-alt" />}
              onClick={() => setDeletingZoneId(zone.id)}
            />
          ) : null
        )}
        trailing={(
          zones.length < MAX_ZONES_PER_TABLE ? (
            <button
              type="button"
              className="h-full w-28 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-vg-gold-dim rounded-[10px] bg-black/8 text-vg-gold-dim cursor-pointer transition-colors duration-180 hover:border-vg-gold hover:text-vg-gold disabled:opacity-50 disabled:cursor-default"
              onClick={() => createZoneMutation.mutate()}
              disabled={createZoneMutation.isPending}
            >
              <Icon icon="lucide:plus" />
              Nova divisão
            </button>
          ) : null
        )}
        renderCard={(character) => (
          <CharacterCard
            character={character}
            fx={fxByCharacter[character.id] ?? null}
            onManaClick={(value) => manaMutation.mutate({ id: character.id, value, currentMana: character.mana_current })}
            onStartDano={(e) => startTargeting('dano', character.id, e)}
            onStartCura={(e) => startTargeting('cura', character.id, e)}
            onStartVidaExtra={(e) => startTargeting('vida-extra', character.id, e)}
            onStartEstado={(e) => startTargeting('estado', character.id, e)}
            onOpenDano={() => openSelfAction('dano', character.id)}
            onOpenCura={() => openSelfAction('cura', character.id)}
            onOpenVidaExtra={() => openSelfAction('vida-extra', character.id)}
            onOpenMana={() => setActionState({ kind: 'mana', characterId: character.id })}
            onOpenEstado={() => openSelfAction('estado', character.id)}
            onOpenEdit={() => setEditCharacterId(character.id)}
            onToggleVisible={() => visibleMutation.mutate({ id: character.id, visible: !character.visible })}
            onRemove={() => setConfirmDeleteId(character.id)}
          />
        )}
      />

      <FormModal
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="bx:trash-alt" />

          Remover personagem?
        </p>

        <p>
          Tem certeza? Esta ação não pode ser desfeita.
        </p>

        <div className="flex gap-2 justify-end">
          <FormButton
            variant="ghost"
            onClick={() => setConfirmDeleteId(null)}
            disabled={deleteMutation.isPending}
          >
            Cancelar
          </FormButton>

          <FormButton
            variant="danger"
            onClick={() => confirmDeleteId !== null && deleteMutation.mutate(confirmDeleteId)}
            disabled={deleteMutation.isPending}
          >
            Remover
          </FormButton>
        </div>
      </FormModal>

      <FormModal
        open={!!deletingZone}
        onClose={() => setDeletingZoneId(null)}
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="bx:trash-alt" />

          Excluir divisão?
        </p>

        <p>
          Tem certeza? As fichas dela serão movidas para a divisão vizinha.
        </p>

        <div className="flex gap-2 justify-end">
          <FormButton
            variant="ghost"
            onClick={() => setDeletingZoneId(null)}
            disabled={deleteZoneMutation.isPending}
          >
            Cancelar
          </FormButton>

          <FormButton
            variant="danger"
            onClick={() => deletingZoneId !== null && deleteZoneMutation.mutate(deletingZoneId)}
            disabled={deleteZoneMutation.isPending}
          >
            Excluir
          </FormButton>
        </div>
      </FormModal>

      <TargetingCursor
        targeting={targeting}
        onPick={handleTargetPick}
        onCancel={() => setTargeting(null)}
      />

      <ActionModals
        code={code}
        character={activeCharacter}
        open={actionState.kind}
        onClose={() => {
          setActionState({ kind: null, characterId: null });
          setPendingSource(null);
        }}
        onApplied={() => {
          refetch();
          setPendingSource(null);
        }}
        sourceCharacterId={pendingSource && pendingSource.kind === actionState.kind ? pendingSource.sourceId : null}
      />

      <CharacterEditModal
        code={code}
        open={!!editCharacter}
        character={editCharacter}
        onClose={() => setEditCharacterId(null)}
      />

      <CreateCharacterModal
        code={code}
        opened={createCharacterOpen}
        onCancel={() => setCreateCharacterOpen(false)}
        onCreated={(character) => afterCreatedNew(ECharacterKind.CHARACTER, character)}
      />

      <CreateNpcModal
        code={code}
        opened={npcModalOpen}
        onCancel={() => setNpcModalOpen(false)}
        onCreated={(character) => afterCreatedNew(ECharacterKind.NPC, character)}
      />

      <CharacterTemplatePicker
        code={code}
        kind={pickerKind ?? ECharacterKind.CHARACTER}
        opened={pickerKind !== null}
        onCancel={() => setPickerKind(null)}
        onCreated={() => setPickerKind(null)}
      />

      <SaveCharacterTemplatePrompt
        candidate={saveCandidate}
        onDone={() => setSaveCandidate(null)}
      />
    </div>
  );
}
