import { appClient } from '@/utils/app-client';
import { PayloadBody } from '@/shared/types/api';
import type { ICharacterMaster } from '../models/Character';
import type { ECharacterType } from '../enums/CharacterType';
import type { EStatusEffect } from '../enums/StatusEffect';

export type UpdateCharacterServicePayload = {
  name?: string;
  image_url?: string | null;
  zone_id?: number;
  type?: `${ECharacterType}`;
  hp_current?: number;
  hp_max?: number;
  extra_hp?: number;
  status_effects?: EStatusEffect[];
  visible?: boolean;
  has_mana?: boolean;
  mana_current?: number;
  mana_max?: number;
  source_character_id?: number | null;
};

export function updateCharacterService({ code, characterId, body }: PayloadBody<UpdateCharacterServicePayload> & { code: string; characterId: number }) {
  return appClient.patch<ICharacterMaster>(`/api/tables/${code}/characters/${characterId}`, { body });
}
