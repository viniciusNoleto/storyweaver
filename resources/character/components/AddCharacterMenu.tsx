'use client';

import { useState } from 'react';
import { Icon } from '@iconify/react';
import { FormModal } from '@/components/form/Modal';
import { FormButton } from '@/components/form/Button';
import { IconButton } from '@/components/vilgard/IconButton';
import { ECharacterKind } from '../enums/CharacterKind';

export function AddCharacterMenu({
  onCreateNew,
  onUseSaved,
}: {
  onCreateNew: (kind: `${ECharacterKind}`) => void;
  onUseSaved: (kind: `${ECharacterKind}`) => void;
}) {
  const [opened, setOpened] = useState(false);
  const [kind, setKind] = useState<`${ECharacterKind}` | null>(null);

  function close() {
    setOpened(false);
    setKind(null);
  }

  function pickAction(action: 'new' | 'saved') {
    if (!kind) return;

    if (action === 'new') onCreateNew(kind);
    else onUseSaved(kind);

    close();
  }

  return (
    <>
      <FormButton
        variant="primary"
        leftIcon="lucide:plus"
        onClick={() => setOpened(true)}
      >
        Adicionar
      </FormButton>

      <FormModal
        open={opened}
        onClose={close}
        wizard
      >
        <div className="flex justify-between items-start mb-0">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-widest uppercase text-vg-gold-dim mt-0 mb-1">
              Cantos e Contos
            </p>

            <p className="font-display text-[23px] text-vg-gold-light m-0 [text-shadow:0_2px_10px_rgba(0,0,0,.5)]">
              {kind ? `Adicionar ${kind === ECharacterKind.NPC ? 'NPC' : 'Personagem'}` : 'Adicionar'}
            </p>
          </div>

          <IconButton
            icon="✕"
            onClick={close}
          />
        </div>

        <div className="h-px bg-[linear-gradient(to_right,transparent,#8a6d24_15%,#8a6d24_85%,transparent)] opacity-55 mt-0.5 mb-1" />

        {!kind ? (
          <>
            <p className="text-vg-text-dim font-semibold text-[14px] mt-0 mb-1">
              O que você quer adicionar à mesa?
            </p>

            <button
              type="button"
              className="flex items-center gap-3.5 justify-start p-4 bg-[rgba(0,0,0,.28)] border border-vg-border rounded-lg text-vg-text font-display text-sm cursor-pointer transition-[border-color_.2s_ease,background_.2s_ease,transform_.18s_ease] hover:border-vg-gold-dim hover:bg-[rgba(201,162,39,.08)] hover:translate-x-0.5"
              onClick={() => setKind(ECharacterKind.CHARACTER)}
            >
              <span className="w-10.5 h-10.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(201,162,39,.18),rgba(0,0,0,.35))] border-[1.5px] border-vg-border flex items-center justify-center shrink-0 text-vg-gold text-[19px]">
                <Icon icon="mingcute:user-1-line" />
              </span>

              <span className="flex flex-col gap-px flex-1 min-w-0">
                <span>
                  Personagem
                </span>

                <span className="text-[13px] font-semibold text-vg-text-dim">
                  Um herói jogável
                </span>
              </span>

              <Icon
                icon="mingcute:right-line"
                className="text-vg-text-faint ml-auto shrink-0"
              />
            </button>

            <button
              type="button"
              className="flex items-center gap-3.5 justify-start p-4 bg-[rgba(0,0,0,.28)] border border-vg-border rounded-lg text-vg-text font-display text-sm cursor-pointer transition-[border-color_.2s_ease,background_.2s_ease,transform_.18s_ease] hover:border-vg-gold-dim hover:bg-[rgba(201,162,39,.08)] hover:translate-x-0.5"
              onClick={() => setKind(ECharacterKind.NPC)}
            >
              <span className="w-10.5 h-10.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(201,162,39,.18),rgba(0,0,0,.35))] border-[1.5px] border-vg-border flex items-center justify-center shrink-0 text-vg-gold text-[19px]">
                <Icon icon="mingcute:ghost-line" />
              </span>

              <span className="flex flex-col gap-px flex-1 min-w-0">
                <span>
                  NPC
                </span>

                <span className="text-[13px] font-semibold text-vg-text-dim">
                  Uma figura rápida de adicionar à cena
                </span>
              </span>

              <Icon
                icon="mingcute:right-line"
                className="text-vg-text-faint ml-auto shrink-0"
              />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="flex items-center gap-3.5 justify-start p-4 bg-[rgba(0,0,0,.28)] border border-vg-border rounded-lg text-vg-text font-display text-sm cursor-pointer transition-[border-color_.2s_ease,background_.2s_ease,transform_.18s_ease] hover:border-vg-gold-dim hover:bg-[rgba(201,162,39,.08)] hover:translate-x-0.5 shadow-[inset_3px_0_0_#8a6d24]"
              onClick={() => pickAction('new')}
            >
              <span className="w-10.5 h-10.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(201,162,39,.18),rgba(0,0,0,.35))] border-[1.5px] border-vg-gold-dim flex items-center justify-center shrink-0 text-vg-gold-light text-[19px] shadow-[0_0_14px_rgba(201,162,39,.25)]">
                <Icon icon="mingcute:sparkles-line" />
              </span>

              <span className="flex flex-col gap-px flex-1 min-w-0">
                <span>
                  Criar novo
                </span>
              </span>

              <Icon
                icon="mingcute:right-line"
                className="text-vg-text-faint ml-auto shrink-0"
              />
            </button>

            <button
              type="button"
              className="flex items-center gap-3.5 justify-start p-4 bg-[rgba(0,0,0,.28)] border border-vg-border rounded-lg text-vg-text font-display text-sm cursor-pointer transition-[border-color_.2s_ease,background_.2s_ease,transform_.18s_ease] hover:border-vg-gold-dim hover:bg-[rgba(201,162,39,.08)] hover:translate-x-0.5"
              onClick={() => pickAction('saved')}
            >
              <span className="w-10.5 h-10.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(201,162,39,.18),rgba(0,0,0,.35))] border-[1.5px] border-vg-border flex items-center justify-center shrink-0 text-vg-gold text-[19px]">
                <Icon icon="mingcute:archive-line" />
              </span>

              <span className="flex flex-col gap-px flex-1 min-w-0">
                <span>
                  Usar um personagem salvo
                </span>
              </span>

              <Icon
                icon="mingcute:right-line"
                className="text-vg-text-faint ml-auto shrink-0"
              />
            </button>

            <button
              type="button"
              className="bg-transparent border-none text-vg-text-dim font-semibold text-[13px] cursor-pointer self-start underline p-0 hover:text-vg-gold-light"
              onClick={() => setKind(null)}
            >
              Voltar
            </button>
          </>
        )}
      </FormModal>
    </>
  );
}
