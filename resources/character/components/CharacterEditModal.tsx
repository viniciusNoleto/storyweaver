'use client';

import { useEffect, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@iconify/react';
import * as yup from 'yup';
import { FormModal } from '@/components/form/Modal';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { Form } from '@/components/form/Form';
import { FormTextInput } from '@/components/form/TextInput';
import { FormNumberInput } from '@/components/form/Number';
import { FormSelect } from '@/components/form/Select';
import { FormButton } from '@/components/form/Button';
import { useValidatedFormState } from '@/utils/state';
import { ImageUploadInput } from './ImageUploadInput';
import { updateCharacterService } from '../services/updateCharacter';
import { GET_TABLE_KEY } from '@/resources/table/services/getTable';
import { ECharacterType } from '../enums/CharacterType';
import type { ICharacterMaster } from '../models/Character';

const CHARACTER_TYPE_OPTIONS = [
  { value: ECharacterType.PC, label: 'Jogador (PC)' },
  { value: ECharacterType.NPC, label: 'NPC' },
  { value: ECharacterType.MONSTRO, label: 'Monstro' },
];

export function CharacterEditModal({
  code,
  open,
  character,
  onClose,
}: {
  code: string;
  open: boolean;
  character: ICharacterMaster | null;
  onClose: () => void;
}) {
  const editCharacterSchema = useMemo(() => yup.object({
    name: yup.string().default('').required('Informe o nome.'),
    image_url: yup.string().default('').optional(),
    type: yup.mixed<`${ECharacterType}`>().oneOf(Object.values(ECharacterType) as `${ECharacterType}`[]).default(ECharacterType.PC).required(),
    hp_current: yup.number().default(1).min(0).required(),
    hp_max: yup.number().default(1).min(1).required(),
    mana_current: yup.number().default(0).min(0).required(),
    mana_max: yup.number().default(0).min(0).required(),
  }), []);

  const {
    state: editState,
    field: editField,
    setState: setEditState,
    setErrors: setEditErrors,
    validate: validateEdit,
  } = useValidatedFormState(editCharacterSchema);

  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!character) return Promise.reject(new Error('sem personagem'));

      return updateCharacterService({
        code,
        characterId: character.id,
        body: {
          name: editState.name,
          image_url: editState.image_url || null,
          type: editState.type as `${ECharacterType}`,
          hp_max: editState.hp_max,
          hp_current: editState.hp_current,
          mana_max: editState.mana_max,
          mana_current: editState.mana_current,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GET_TABLE_KEY(code) });
      onClose();
    },
  });

  useEffect(() => {
    if (character) {
      setEditState({
        name: character.name,
        image_url: character.image_url ?? '',
        type: character.type,
        hp_current: character.hp_current,
        hp_max: character.hp_max,
        mana_current: character.mana_current,
        mana_max: character.mana_max,
      });
      setEditErrors({});
      saveMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character?.id]);

  async function submit() {
    if (!await validateEdit()) return;

    saveMutation.mutate();
  }

  if (!character) return null;

  return (
    <FormModal
      open={open}
      onClose={onClose}
      wide
    >
      <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
        <Icon icon="mingcute:pencil-line" />

        {`Editar ${character.name}`}
      </p>

      {saveMutation.isError ? (
        <ErrorBanner
          message={(saveMutation.error as any)?.data?.message?.['pt-br'] ?? 'Não foi possível salvar as alterações. Tente novamente.'}
          onDismiss={() => saveMutation.reset()}
        />
      ) : null}

      <Form
        onSubmit={submit}
        className="flex flex-col gap-1.5"
      >
        <span className="text-[10.5px] tracking-[.07em] uppercase text-vg-gold-dim font-semibold mt-1.5 -mb-0.5 pt-2.5 border-t border-vg-border">
          Identidade
        </span>

        <ImageUploadInput
          value={editState.image_url}
          onChange={editField('image_url').onChange}
        />

        <label className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim">
          Nome

          <FormTextInput
            {...editField('name')}
          />
        </label>

        <label className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim">
          Tipo

          <FormSelect<`${ECharacterType}`>
            data={CHARACTER_TYPE_OPTIONS}
            {...editField('type')}
          />
        </label>

        <div className="flex gap-2">
          <label
            className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim flex-1"
          >
            Vida atual

            <FormNumberInput
              min={0}
              {...editField('hp_current')}
            />
          </label>

          <label
            className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim flex-1"
          >
            Vida máx.

            <FormNumberInput
              min={1}
              {...editField('hp_max')}
            />
          </label>
        </div>

        <div className="flex gap-2">
          <label
            className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim flex-1"
          >
            Mana atual

            <FormNumberInput
              min={0}
              {...editField('mana_current')}
            />
          </label>

          <label
            className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim flex-1"
          >
            Mana máx.

            <FormNumberInput
              min={0}
              {...editField('mana_max')}
            />
          </label>
        </div>

        <FormButton
          type="submit"
          variant="primary"
          leftIcon="mingcute:check-line"
          loading={saveMutation.isPending}
        >
          Salvar
        </FormButton>
      </Form>
    </FormModal>
  );
}
