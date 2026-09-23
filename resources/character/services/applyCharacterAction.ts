import { appClient } from '@/utils/app-client';
import { PayloadBody } from '@/shared/types/api';
import type { ICharacterMaster } from '../models/Character';

export type ApplyCharacterActionServicePayload = {
  type: 'damage' | 'heal' | 'mana-spend' | 'mana-restore' | 'extra-add' | 'extra-remove';
  amount: number;
  source_character_id?: number | null;
};

export function applyCharacterActionService({ code, characterId, body }: PayloadBody<ApplyCharacterActionServicePayload> & { code: string; characterId: number }) {
  return appClient.post<ICharacterMaster>(`/api/tables/${code}/characters/${characterId}/actions`, { body });
}
