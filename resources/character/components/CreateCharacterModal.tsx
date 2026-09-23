'use client';

import { useMemo } from 'react';
import { useMutation } from '@tanstack/react-query';
import * as yup from 'yup';
import { FormModal } from '@/components/form/Modal';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { Form } from '@/components/form/Form';
import { FormTextInput } from '@/components/form/TextInput';
import { FormNumberInput } from '@/components/form/Number';
import { FormButton } from '@/components/form/Button';
import { useValidatedFormState } from '@/utils/state';
import { ImageUploadInput } from './ImageUploadInput';
import { createCharacterService } from '../services/createCharacter';
import { ECharacterType } from '../enums/CharacterType';
import type { ICharacterMaster } from '../models/Character';

export function CreateCharacterModal({
  code,
  opened,
  onCancel,
  onCreated,
}: {
  code: string;
  opened: boolean;
  onCancel: () => void;
  onCreated: (character: ICharacterMaster) => void;
}) {
  const createCharacterSchema = useMemo(() => yup.object({
    name: yup.string().default('').required('Informe o nome do personagem.'),
    image_url: yup.string().default('').optional(),
    hp_max: yup.number().default(1).min(1).required(),
    mana_max: yup.number().default(0).min(0).required(),
  }), []);

  const {
    state: characterState,
    field: characterField,
    setState: setCharacterState,
    validate: validateCharacter,
  } = useValidatedFormState(createCharacterSchema);

  function reset() {
    setCharacterState(createCharacterSchema.getDefault());
    createCharacterMutation.reset();
  }

  function cancel() {
    reset();
    onCancel();
  }

  const createCharacterMutation = useMutation({
    mutationFn: () => createCharacterService({
      code,
      body: {
        name: characterState.name.trim(),
        image_url: characterState.image_url || null,
        type: ECharacterType.PC,
        hp_current: characterState.hp_max,
        hp_max: characterState.hp_max,
        has_mana: characterState.mana_max > 0,
        mana_current: characterState.mana_max,
        mana_max: characterState.mana_max,
      },
    }),
    onSuccess: (res) => {
      const created = res.data;

      reset();
      onCreated(created);
    },
  });

  async function submit() {
    if (!await validateCharacter()) return;

    createCharacterMutation.mutate();
  }

  return (
    <FormModal
      open={opened}
      onClose={cancel}
    >
      <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
        Novo Personagem
      </p>

      {createCharacterMutation.isError ? (
        <ErrorBanner
          message={(createCharacterMutation.error as any)?.data?.message?.['pt-br'] ?? 'Não foi possível criar o personagem. Tente novamente.'}
          onDismiss={() => createCharacterMutation.reset()}
        />
      ) : null}

      <Form
        onSubmit={submit}
        className="flex flex-col gap-1.5"
      >
        <FormTextInput
          placeholder="Nome do personagem *"
          {...characterField('name')}
          trim
          autoFocus
        />

        <ImageUploadInput
          value={characterState.image_url}
          onChange={characterField('image_url').onChange}
        />

        <label className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim">
          Vida máxima

          <FormNumberInput
            className="mt-px"
            min={1}
            {...characterField('hp_max')}
          />
        </label>

        <label className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim">
          Mana máxima

          <FormNumberInput
            className="mt-px"
            min={0}
            {...characterField('mana_max')}
          />
        </label>

        <FormButton
          type="submit"
          variant="primary"
          leftIcon="mingcute:check-line"
          loading={createCharacterMutation.isPending}
        >
          Criar
        </FormButton>
      </Form>
    </FormModal>
  );
}
