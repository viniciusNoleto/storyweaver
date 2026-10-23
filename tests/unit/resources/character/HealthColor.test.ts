import { describe, expect, it } from 'vitest';
import { healthColor, healthPercent } from '@/resources/character/models/HealthColor';

describe('healthPercent', () => {
  it.each([
    [10, 10, 0, 100],
    [5, 10, 0, 50],
    [0, 10, 0, 0],
    [0, 15, 5, 25],
    [10, 10, 10, 100],
  ])('(%i + extra %i) / max %i → %i%%', (current, max, extra, expected) => {
    expect(healthPercent(current, max, extra)).toBe(expected);
  });

  it('usa vida extra 0 por padrão', () => {
    expect(healthPercent(3, 4)).toBe(75);
  });

  it('clampa entre 0 e 100', () => {
    expect(healthPercent(-5, 10)).toBe(0);
    expect(healthPercent(50, 10)).toBe(100);
  });

  it('máximo efetivo ≤ 0 vale 0% (nunca divide por zero)', () => {
    expect(healthPercent(5, 0)).toBe(0);
    expect(healthPercent(5, -3, 1)).toBe(0);
  });
});

describe('healthColor', () => {
  it.each([
    [0, '#c0392b'],
    [25, '#d97f1d'],
    [50, '#f1c40f'],
    [75, '#8cb938'],
    [100, '#27ae60'],
  ])('%i%% → %s (lerp RGB vermelho → amarelo → verde)', (percent, expected) => {
    expect(healthColor(percent, 100)).toBe(expected);
  });

  it('considera a vida extra no numerador e no denominador', () => {
    expect(healthColor(0, 15, 5)).toBe('#d97f1d');
  });

  it('valores fora da faixa ficam nas cores puras das pontas', () => {
    expect(healthColor(-10, 10)).toBe('#c0392b');
    expect(healthColor(999, 10)).toBe('#27ae60');
    expect(healthColor(3, 0)).toBe('#c0392b');
  });

  it('sempre devolve hex minúsculo de 6 dígitos', () => {
    for (let hp = 0; hp <= 37; hp++) expect(healthColor(hp, 37)).toMatch(/^#[0-9a-f]{6}$/);
  });
});
