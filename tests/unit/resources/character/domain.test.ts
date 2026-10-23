import { afterEach, describe, expect, it, vi } from 'vitest';
import { FEMALE_FANTASY_NAMES, MALE_FANTASY_NAMES, pickRandomFantasyName } from '@/resources/character/data/FantasyNames';
import { STATUS_EFFECT_VISUAL } from '@/resources/character/models/StatusEffectVisual';
import { EStatusEffect } from '@/resources/character/enums/StatusEffect';
import { CAST_FX_DURATION_MS, CAST_GAP_MS, RECEIVE_FX_DURATION_MS } from '@/resources/character/models/ActionTiming';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('pickRandomFantasyName', () => {
  it('sorteia da lista do gênero pedido', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    expect(pickRandomFantasyName('male')).toBe(MALE_FANTASY_NAMES[0]);
    expect(pickRandomFantasyName('female')).toBe(FEMALE_FANTASY_NAMES[0]);
  });

  it('nunca estoura o fim da lista', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9999999);

    expect(pickRandomFantasyName('male')).toBe(MALE_FANTASY_NAMES.at(-1));
    expect(pickRandomFantasyName('female')).toBe(FEMALE_FANTASY_NAMES.at(-1));
  });

  it('listas não têm nomes vazios', () => {
    for (const name of [...MALE_FANTASY_NAMES, ...FEMALE_FANTASY_NAMES]) expect(name.trim()).not.toBe('');
  });
});

describe('STATUS_EFFECT_VISUAL', () => {
  it('cobre todas as condições do enum com label, cor hex e ícone Iconify', () => {
    expect(Object.keys(STATUS_EFFECT_VISUAL).sort()).toEqual(Object.values(EStatusEffect).sort());

    for (const visual of Object.values(STATUS_EFFECT_VISUAL)) {
      expect(visual.label).not.toBe('');
      expect(visual.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(visual.iconName).toMatch(/^(mingcute|bx|lucide):[a-z0-9-]+$/);
    }
  });
});

describe('ActionTiming', () => {
  it('o efeito de "lançar" cobre o atraso de ida, o efeito de recebimento e o de volta', () => {
    expect(CAST_FX_DURATION_MS).toBe(CAST_GAP_MS * 2 + RECEIVE_FX_DURATION_MS);
  });
});
