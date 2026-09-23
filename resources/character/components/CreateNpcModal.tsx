'use client';

import { useMemo } from 'react';
import { useMutation } from '@tanstack/react-query';
import * as yup from 'yup';
import { FormModal } from '@/components/form/Modal';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { Form } from '@/components/form/Form';
import { FormTextInput } from '@/components/form/TextInput';
import { FormNumberInput } from '@/components/form/Number';
import { FormSwitch } from '@/components/form/Switch';
import { FormButton } from '@/components/form/Button';
import { useValidatedFormState } from '@/utils/state';
import { ImageUploadInput } from './ImageUploadInput';
import { RandomNameButton } from './RandomNameButton';
import { createCharacterService } from '../services/createCharacter';
import { ECharacterType } from '../enums/CharacterType';
import type { ICharacterMaster } from '../models/Character';

export function CreateNpcModal({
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
  const createNpcSchema = useMemo(() => yup.object({
    name: yup.string().default('').required('Informe o nome do NPC.'),
    image_url: yup.string().default('').optional(),
    hp_max: yup.number().default(1).min(1).required(),
    visible: yup.boolean().default(false).required(),
  }), []);

  const {
    state: npcState,
    field: npcField,
    setState: setNpcState,
    validate: validateNpc,
  } = useValidatedFormState(createNpcSchema);

  function reset() {
    setNpcState(createNpcSchema.getDefault());
    createNpcMutation.reset();
  }

  function cancel() {
    reset();
    onCancel();
  }

  const createNpcMutation = useMutation({
    mutationFn: () => createCharacterService({
      code,
      body: {
        name: npcState.name.trim(),
        image_url: npcState.image_url || null,
        type: ECharacterType.NPC,
        hp_current: npcState.hp_max,
        hp_max: npcState.hp_max,
        visible: npcState.visible,
      },
    }),
    onSuccess: (res) => {
      const created = res.data;

      reset();
      onCreated(created);
    },
  });

  async function submit() {
    if (!await validateNpc()) return;

    createNpcMutation.mutate();
  }

  return (
    <FormModal
      open={opened}
      onClose={cancel}
    >
      <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
        Novo NPC
      </p>

      {createNpcMutation.isError ? (
        <ErrorBanner
          message={(createNpcMutation.error as any)?.data?.message?.['pt-br'] ?? 'Não foi possível criar o NPC. Tente novamente.'}
          onDismiss={() => createNpcMutation.reset()}
        />
      ) : null}

      <Form
        onSubmit={submit}
        className="flex flex-col gap-1.5"
      >
        <div className="flex items-center gap-1.5">
          <FormTextInput
            className="flex-1 min-w-0"
            placeholder="Nome do NPC *"
            {...npcField('name')}
            trim
            autoFocus
          />

          <RandomNameButton onPick={npcField('name').onChange} />
        </div>

        <ImageUploadInput
          value={npcState.image_url}
          onChange={npcField('image_url').onChange}
        />

        <label className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim">
          Vida máxima

          <FormNumberInput
            className="mt-px"
            min={1}
            {...npcField('hp_max')}
          />
        </label>

        <div className="flex items-center justify-between gap-1.5 shrink-0 pt-1.25 border-t border-vg-border">
          <span className="edit-lbl flex flex-col gap-1 text-[11.5px] font-semibold tracking-[.04em] uppercase text-vg-text-dim">
            Visível na Exibição
          </span>

          <FormSwitch
            {...npcField('visible')}
          />
        </div>

        <FormButton
          type="submit"
          variant="primary"
          leftIcon="mingcute:check-line"
          loading={createNpcMutation.isPending}
        >
          Criar
        </FormButton>
      </Form>
    </FormModal>
  );
}
