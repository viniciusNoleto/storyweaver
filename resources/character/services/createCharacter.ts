import { appClient } from '@/utils/app-client';
import { PayloadBody } from '@/shared/types/api';
import type { ICharacterMaster } from '../models/Character';
import type { ECharacterType } from '../enums/CharacterType';
import type { EStatusEffect } from '../enums/StatusEffect';

export type CreateCharacterServicePayload = {
  name: string;
  image_url?: string | null;
  type?: `${ECharacterType}`;
  hp_current?: number;
  hp_max?: number;
  extra_hp?: number;
  status_effects?: EStatusEffect[];
  visible?: boolean;
  has_mana?: boolean;
  mana_current?: number;
  mana_max?: number;
};

export function createCharacterService({ code, body }: PayloadBody<CreateCharacterServicePayload> & { code: string }) {
  return appClient.post<ICharacterMaster>(`/api/tables/${code}/characters`, { body });
}
