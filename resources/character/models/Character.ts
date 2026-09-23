import type { ECharacterType } from '../enums/CharacterType';
import type { EStatusEffect } from '../enums/StatusEffect';

interface ICharacterBase {
  id: number;
  table_id: number;
  name: string;
  image_url: string | null;
  type: `${ECharacterType}`;
  zone_id: number;
  status_effects: EStatusEffect[];
  created_at: string | null;
  updated_at: string | null;
}

interface ICharacterMana {
  has_mana: boolean;
  mana_current: number;
  mana_max: number;
}

export interface ICharacterMaster extends ICharacterBase, ICharacterMana {
  hp_current: number;
  hp_max: number;
  extra_hp: number;
  visible: boolean;
}

export interface ICharacterDisplay extends ICharacterBase, ICharacterMana {
  hp_color: string;
  is_defeated: boolean;
}
