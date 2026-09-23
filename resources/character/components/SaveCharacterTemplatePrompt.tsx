'use client';

import { useMutation } from '@tanstack/react-query';
import { FormModal } from '@/components/form/Modal';
import { FormButton } from '@/components/form/Button';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { createCharacterTemplateService } from '../services/createCharacterTemplate';
import type { ECharacterKind } from '../enums/CharacterKind';
import { useState } from 'react';

export type SaveCharacterTemplateCandidate = {
  kind: `${ECharacterKind}`;
  name: string;
  image_url: string | null;
  hp_max: number;
  has_mana: boolean;
  mana_max: number;
};

export function SaveCharacterTemplatePrompt({
  candidate,
  onDone,
}: {
  candidate: SaveCharacterTemplateCandidate | null;
  onDone: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!candidate) return Promise.reject(new Error('sem candidato'));

      return createCharacterTemplateService({ body: candidate });
    },
    onSuccess: () => {
      setError(null);
      onDone();
    },
    onError: (err: any) => {
      setError(err?.data?.message?.['pt-br'] ?? 'Não foi possível salvar o personagem. Tente novamente.');
    },
  });

  return (
    <FormModal
      open={!!candidate}
      onClose={onDone}
    >
      {candidate ? (
        <>
          <p className="flex items-center gap-1.5 font-display text-xs text-vg-gold-light m-0 leading-[1.3]">
            Salvar para reutilização futura?
          </p>

          {error ? (
            <ErrorBanner
              message={error}
              onDismiss={() => setError(null)}
            />
          ) : null}

          <p>
            {`Guardar "${candidate.name}" como um molde permite adicioná-lo de novo, em qualquer mesa futura, sem preencher tudo outra vez.`}
          </p>

          <div className="flex gap-2 justify-end">
            <FormButton
              variant="ghost"
              onClick={onDone}
              disabled={saveMutation.isPending}
            >
              Não, obrigado
            </FormButton>

            <FormButton
              variant="primary"
              leftIcon="mingcute:check-line"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
            >
              Sim, salvar
            </FormButton>
          </div>
        </>
      ) : null}
    </FormModal>
  );
}
