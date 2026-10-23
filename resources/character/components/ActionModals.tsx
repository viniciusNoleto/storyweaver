'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@iconify/react';
import { FormModal } from '@/components/form/Modal';
import { FormButton } from '@/components/form/Button';
import { FieldNumber } from '@/components/vilgard/Field';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { cn } from '@/libs/cn';
import { applyCharacterActionService } from '../services/applyCharacterAction';
import { updateCharacterService } from '../services/updateCharacter';
import { GET_TABLE_KEY } from '@/resources/table/services/getTable';
import { getCachedMasterCharacter, setCachedMasterCharacter } from '@/resources/table/hooks/tableSnapshotCache';
import { useSerialQueue } from '@/utils/hooks';
import { EStatusEffect } from '../enums/StatusEffect';
import { STATUS_EFFECT_VISUAL } from '../models/StatusEffectVisual';
import type { ICharacterMaster } from '../models/Character';

export type ActionModalKind = 'dano' | 'cura' | 'vida-extra' | 'mana' | 'estado' | null;

export interface ActionModalsProps {
  code: string;
  character: ICharacterMaster | null;
  open: ActionModalKind;
  onClose: () => void;
  onApplied: () => void;
  sourceCharacterId?: number | null;
}

function focusRef(ref: React.RefObject<HTMLElement | null>) {
  ref.current?.focus();
}

function handleFieldArrowDown(event: React.KeyboardEvent<HTMLInputElement>, nextRef: React.RefObject<HTMLElement | null>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

  event.preventDefault();

  if (event.key === 'ArrowDown') focusRef(nextRef);
}

function handleButtonArrowNav(event: React.KeyboardEvent<HTMLButtonElement | HTMLAnchorElement>, prevRef: React.RefObject<HTMLElement | null>, nextRef?: React.RefObject<HTMLElement | null>) {
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;

  event.preventDefault();

  if (event.key === 'ArrowUp') focusRef(prevRef);
  else if (nextRef) focusRef(nextRef);
}

export function ActionModals({ code, character, open, onClose, onApplied, sourceCharacterId }: ActionModalsProps) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const danoFieldRef = useRef<HTMLInputElement>(null);
  const danoButtonRef = useRef<HTMLButtonElement>(null);
  const curaFieldRef = useRef<HTMLInputElement>(null);
  const curaButtonRef = useRef<HTMLButtonElement>(null);
  const extraFieldRef = useRef<HTMLInputElement>(null);
  const extraAddButtonRef = useRef<HTMLButtonElement>(null);
  const extraRemoveButtonRef = useRef<HTMLButtonElement>(null);
  const manaFieldRef = useRef<HTMLInputElement>(null);
  const manaRestoreButtonRef = useRef<HTMLButtonElement>(null);
  const manaSpendButtonRef = useRef<HTMLButtonElement>(null);

  const actionMutation = useMutation({
    mutationFn: (body: { type: 'damage' | 'heal' | 'extra-add' | 'extra-remove' | 'mana-spend' | 'mana-restore'; amount: number }) => {
      if (!character) return Promise.reject(new Error('sem personagem'));

      return applyCharacterActionService({ code, characterId: character.id, body: { ...body, source_character_id: sourceCharacterId ?? null } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GET_TABLE_KEY(code) });
      setAmount('');
      onApplied();
      onClose();
    },
    onError: (err: any) => {
      setError(err?.data?.message?.['pt-br'] ?? 'Não foi possível aplicar a ação. Tente novamente.');
    },
  });

  const isTargetedEstado = open === 'estado' && sourceCharacterId != null;

  const [pendingEffects, setPendingEffects] = useState<EStatusEffect[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open === 'estado' && character) setPendingEffects(character.status_effects);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, character?.id]);

  const conditionQueue = useSerialQueue();

  // Cliques rápidos viram requisições em fila; cada uma calcula a lista a partir do
  // resultado da anterior (via cache), não das props que ainda não foram atualizadas.
  const conditionMutation = useMutation({
    mutationFn: (change: { toggle: EStatusEffect } | { set: EStatusEffect[] }) => {
      if (!character) return Promise.reject(new Error('sem personagem'));

      const characterId = character.id;
      const fallbackEffects = character.status_effects;
      const source = sourceCharacterId ?? null;

      return conditionQueue(async () => {
        const current = getCachedMasterCharacter(queryClient, code, characterId)?.status_effects ?? fallbackEffects;
        const status_effects = 'set' in change
          ? change.set
          : current.includes(change.toggle) ? current.filter((e) => e !== change.toggle) : [...current, change.toggle];

        const res = await updateCharacterService({ code, characterId, body: { status_effects, source_character_id: source } });

        setCachedMasterCharacter(queryClient, code, res.data);

        return res;
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GET_TABLE_KEY(code) });
      onApplied();

      if (isTargetedEstado) onClose();
    },
    onError: (err: any) => {
      setError(err?.data?.message?.['pt-br'] ?? 'Não foi possível atualizar os estados. Tente novamente.');
    },
  });

  if (!character) return null;

  function toggleCondition(effect: EStatusEffect) {
    if (!character) return;

    if (isTargetedEstado) {
      setPendingEffects((prev) => (prev.includes(effect) ? prev.filter((e) => e !== effect) : [...prev, effect]));
      return;
    }

    conditionMutation.mutate({ toggle: effect });
  }

  return (
    <>
      <FormModal
        open={open === 'dano'}
        onClose={onClose}
        accentColor="#a83f4a"
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="mingcute:sword-line" />

          {`Aplicar dano em ${character.name}`}
        </p>

        {error ? (
          <ErrorBanner
            message={error}
            onDismiss={() => setError(null)}
          />
        ) : null}

        <FieldNumber
          ref={danoFieldRef}
          min={0}
          placeholder="Quantidade"
          value={amount}
          onChange={(value) => setAmount(String(value))}
          withKeyboardEvents={false}
          onKeyDown={(e) => {
            handleFieldArrowDown(e, danoButtonRef);

            if (e.key === 'Enter') actionMutation.mutate({ type: 'damage', amount: Number(amount) || 0 });
          }}
          autoFocus
        />

        <FormButton
          ref={danoButtonRef}
          variant="primary"
          onClick={() => actionMutation.mutate({ type: 'damage', amount: Number(amount) || 0 })}
          onKeyDown={(e) => handleButtonArrowNav(e, danoFieldRef)}
          disabled={actionMutation.isPending}
        >
          Aplicar dano
        </FormButton>
      </FormModal>

      <FormModal
        open={open === 'cura'}
        onClose={onClose}
        accentColor="#7a9b5c"
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="mingcute:heart-line" />

          {`Curar ${character.name}`}
        </p>

        {error ? (
          <ErrorBanner
            message={error}
            onDismiss={() => setError(null)}
          />
        ) : null}

        <FieldNumber
          ref={curaFieldRef}
          min={0}
          placeholder="Quantidade"
          value={amount}
          onChange={(value) => setAmount(String(value))}
          withKeyboardEvents={false}
          onKeyDown={(e) => {
            handleFieldArrowDown(e, curaButtonRef);

            if (e.key === 'Enter') actionMutation.mutate({ type: 'heal', amount: Number(amount) || 0 });
          }}
          autoFocus
        />

        <FormButton
          ref={curaButtonRef}
          variant="primary"
          onClick={() => actionMutation.mutate({ type: 'heal', amount: Number(amount) || 0 })}
          onKeyDown={(e) => handleButtonArrowNav(e, curaFieldRef)}
          disabled={actionMutation.isPending}
        >
          Aplicar cura
        </FormButton>
      </FormModal>

      <FormModal
        open={open === 'vida-extra'}
        onClose={onClose}
        accentColor="#c9a227"
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="bx:shield-plus" />

          {`Vida extra de ${character.name}`}
        </p>

        {error ? (
          <ErrorBanner
            message={error}
            onDismiss={() => setError(null)}
          />
        ) : null}

        <FieldNumber
          ref={extraFieldRef}
          min={0}
          placeholder="Quantidade"
          value={amount}
          onChange={(value) => setAmount(String(value))}
          withKeyboardEvents={false}
          onKeyDown={(e) => handleFieldArrowDown(e, extraAddButtonRef)}
          autoFocus
        />

        <FormButton
          ref={extraAddButtonRef}
          variant="primary"
          leftIcon="lucide:plus"
          onClick={() => actionMutation.mutate({ type: 'extra-add', amount: Number(amount) || 0 })}
          onKeyDown={(e) => handleButtonArrowNav(e, extraFieldRef, extraRemoveButtonRef)}
          disabled={actionMutation.isPending}
        >
          Adicionar
        </FormButton>

        <FormButton
          ref={extraRemoveButtonRef}
          variant="ghost"
          leftIcon="lucide:minus"
          onClick={() => actionMutation.mutate({ type: 'extra-remove', amount: Number(amount) || 0 })}
          onKeyDown={(e) => handleButtonArrowNav(e, extraAddButtonRef)}
          disabled={actionMutation.isPending}
        >
          Retirar
        </FormButton>
      </FormModal>

      <FormModal
        open={open === 'mana'}
        onClose={onClose}
        accentColor="#4a8cc7"
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="mingcute:drop-line" />

          {`Mana de ${character.name}`}
        </p>

        {error ? (
          <ErrorBanner
            message={error}
            onDismiss={() => setError(null)}
          />
        ) : null}

        <p className="text-vg-text-dim font-medium text-[13px]">
          {`Atual: ${character.mana_current}/${character.mana_max}`}
        </p>

        <FieldNumber
          ref={manaFieldRef}
          min={0}
          placeholder="Quantidade"
          value={amount}
          onChange={(value) => setAmount(String(value))}
          withKeyboardEvents={false}
          onKeyDown={(e) => handleFieldArrowDown(e, manaRestoreButtonRef)}
          autoFocus
        />

        <FormButton
          ref={manaRestoreButtonRef}
          variant="primary"
          leftIcon="lucide:plus"
          onClick={() => actionMutation.mutate({ type: 'mana-restore', amount: Number(amount) || 0 })}
          onKeyDown={(e) => handleButtonArrowNav(e, manaFieldRef, manaSpendButtonRef)}
          disabled={actionMutation.isPending}
        >
          Restaurar
        </FormButton>

        <FormButton
          ref={manaSpendButtonRef}
          variant="ghost"
          leftIcon="lucide:minus"
          onClick={() => actionMutation.mutate({ type: 'mana-spend', amount: Number(amount) || 0 })}
          onKeyDown={(e) => handleButtonArrowNav(e, manaRestoreButtonRef)}
          disabled={actionMutation.isPending}
        >
          Gastar
        </FormButton>
      </FormModal>

      <FormModal
        open={open === 'estado'}
        onClose={onClose}
        accentColor="#b592ae"
      >
        <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
          <Icon icon="mingcute:sparkles-line" />

          {`Estados de ${character.name}`}
        </p>

        {error ? (
          <ErrorBanner
            message={error}
            onDismiss={() => setError(null)}
          />
        ) : null}

        <div className="grid grid-cols-2 gap-1.75">
          {Object.values(EStatusEffect).map((effect) => {
            const visual = STATUS_EFFECT_VISUAL[effect];
            const active = isTargetedEstado ? pendingEffects.includes(effect) : character.status_effects.includes(effect);

            return (
              <button
                type="button"
                key={effect}
                className={cn(
                  'flex items-center gap-1.5 text-[12.5px] font-semibold py-1.5 px-2 rounded-md border cursor-pointer transition-[transform,box-shadow] duration-150 ease-[ease] text-[color:color-mix(in_srgb,var(--cond-color)_78%,--theme(--color-vg-text))]',
                  active
                    ? 'bg-[color:color-mix(in_srgb,var(--cond-color)_38%,rgba(0,0,0,.3))] border-(--cond-color) shadow-[0_0_10px_color-mix(in_srgb,var(--cond-color)_50%,transparent)]'
                    : 'bg-[color:color-mix(in_srgb,var(--cond-color)_14%,rgba(0,0,0,.3))] border-[color:color-mix(in_srgb,var(--cond-color)_55%,--theme(--color-vg-border))]',
                )}
                style={{ '--cond-color': visual.color } as React.CSSProperties}
                onClick={() => toggleCondition(effect)}
              >
                {active ? <Icon icon="mingcute:check-line" /> : null}

                {visual.label}
              </button>
            );
          })}
        </div>

        {isTargetedEstado ? (
          <FormButton
            variant="primary"
            onClick={() => conditionMutation.mutate({ set: pendingEffects })}
            disabled={conditionMutation.isPending}
          >
            Confirmar
          </FormButton>
        ) : null}
      </FormModal>
    </>
  );
}
