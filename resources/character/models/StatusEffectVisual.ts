import { EStatusEffect } from '../enums/StatusEffect';

export interface IStatusEffectVisual {
  label: string;
  color: string;
  iconName: string; // ícone Iconify, ex: 'mingcute:star-line' — ver .claude/rules/components-icons.md
}

export const STATUS_EFFECT_VISUAL: Record<EStatusEffect, IStatusEffectVisual> = {
  [EStatusEffect.ATORDOADO]: { label: 'Atordoado', color: '#d4b876', iconName: 'mingcute:star-line' },
  [EStatusEffect.ENVENENADO]: { label: 'Envenenado', color: '#7fa376', iconName: 'lucide:radiation' },
  [EStatusEffect.PRESO]: { label: 'Preso', color: '#a3927a', iconName: 'mingcute:link-2-line' },
  [EStatusEffect.SANGRANDO]: { label: 'Sangrando', color: '#b06868', iconName: 'mingcute:drop-line' },
  [EStatusEffect.DORMINDO]: { label: 'Dormindo', color: '#9088ab', iconName: 'mingcute:moon-stars-line' },
  [EStatusEffect.ENFEITICADO]: { label: 'Enfeitiçado', color: '#b592ae', iconName: 'mingcute:sparkles-line' },
};
