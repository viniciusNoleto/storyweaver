'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Icon } from '@iconify/react';
import { FormModal } from '@/components/form/Modal';
import { IconButton } from '@/components/vilgard/IconButton';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { getCharacterTemplatesService, GET_CHARACTER_TEMPLATES_KEY } from '../services/getCharacterTemplates';
import { deleteCharacterTemplateService } from '../services/deleteCharacterTemplate';
import { createCharacterService } from '../services/createCharacter';
import { ECharacterKind } from '../enums/CharacterKind';
import { ECharacterType } from '../enums/CharacterType';
import type { ICharacterTemplate } from '../models/CharacterTemplate';
import type { ICharacterMaster } from '../models/Character';
import { useState } from 'react';

export function CharacterTemplatePicker({
  code,
  kind,
  opened,
  onCancel,
  onCreated,
}: {
  code: string;
  kind: `${ECharacterKind}`;
  opened: boolean;
  onCancel: () => void;
  onCreated: (character: ICharacterMaster) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: GET_CHARACTER_TEMPLATES_KEY(kind),
    queryFn: ({ signal }) => getCharacterTemplatesService({ signal, kind }),
    enabled: opened,
  });

  const useTemplateMutation = useMutation({
    mutationFn: (template: ICharacterTemplate) => createCharacterService({
      code,
      body: {
        name: template.name,
        image_url: template.image_url,
        type: kind === ECharacterKind.NPC ? ECharacterType.NPC : ECharacterType.PC,
        hp_current: template.hp_max,
        hp_max: template.hp_max,
        has_mana: template.has_mana,
        mana_current: template.mana_max,
        mana_max: template.mana_max,
      },
    }),
    onSuccess: (res) => {
      onCreated(res.data);
    },
    onError: (err: any) => {
      setError(err?.data?.message?.['pt-br'] ?? 'Não foi possível adicionar o personagem. Tente novamente.');
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (templateId: number) => deleteCharacterTemplateService({ templateId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: GET_CHARACTER_TEMPLATES_KEY(kind) }),
    onError: (err: any) => {
      setError(err?.data?.message?.['pt-br'] ?? 'Não foi possível remover o personagem salvo.');
    },
  });

  const templates = data?.data ?? [];

  return (
    <FormModal
      open={opened}
      onClose={onCancel}
      wizard
    >
      <div className="flex justify-between items-start mb-0">
        <div>
          <p className="flex items-center gap-1.5 text-[10.5px] tracking-widest uppercase text-vg-gold-dim mt-0 mb-1">
            Cantos e Contos
          </p>

          <p className="font-display text-[23px] text-vg-gold-light m-0 [text-shadow:0_2px_10px_rgba(0,0,0,.5)]">
            Personagens salvos
          </p>
        </div>

        <IconButton
          icon="✕"
          onClick={onCancel}
        />
      </div>

      <div className="h-px bg-[linear-gradient(to_right,transparent,#8a6d24_15%,#8a6d24_85%,transparent)] opacity-55 mt-0.5 mb-1" />

      {error ? (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {isLoading ? (
        <p className="text-vg-text-dim font-semibold text-[13px] text-center py-5">
          Carregando...
        </p>
      ) : null}

      {!isLoading && templates.length === 0 ? (
        <p className="text-vg-text-dim font-semibold text-[13px] text-center py-5">
          Nenhum personagem salvo ainda.
        </p>
      ) : null}

      {!isLoading && templates.length > 0 ? (
        <div className="flex flex-col gap-0">
          {templates.map((template) => (
            <div
              key={template.id}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                className="flex items-center gap-2.5 p-2.5 px-3 bg-[rgba(0,0,0,.28)] border border-vg-border rounded-md text-vg-text text-sm cursor-pointer transition-[border-color_.2s_ease,background_.2s_ease,box-shadow_.2s_ease] w-full text-left hover:border-vg-gold-dim hover:bg-[rgba(201,162,39,.08)] hover:shadow-[0_0_16px_rgba(201,162,39,.1)]"
                disabled={useTemplateMutation.isPending}
                onClick={() => useTemplateMutation.mutate(template)}
              >
                <span className="w-7.5 h-7.5 shrink-0 basis-7.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(201,162,39,.15),rgba(0,0,0,.3))] border border-vg-border flex items-center justify-center text-vg-gold text-sm">
                  <Icon icon="mingcute:user-1-line" />
                </span>

                <span className="flex flex-col gap-px flex-1 min-w-0">
                  <span className="flex-1">
                    {template.name}
                  </span>

                  <span className="text-[13px] font-semibold text-vg-text-dim">
                    {`Vida: ${template.hp_max}${template.has_mana ? ` · Mana: ${template.mana_max}` : ''}`}
                  </span>
                </span>
              </button>

              <IconButton
                icon={<Icon icon="bx:trash-alt" />}
                disabled={deleteTemplateMutation.isPending}
                onClick={() => deleteTemplateMutation.mutate(template.id)}
                title="Remover dos salvos"
              />
            </div>
          ))}
        </div>
      ) : null}
    </FormModal>
  );
}
