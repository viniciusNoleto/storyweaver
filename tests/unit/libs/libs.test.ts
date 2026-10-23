import { describe, expect, it, vi } from 'vitest';
import { cn } from '@/libs/cn';
import { publish, subscribe } from '@/libs/realtime';
import { colorVariations, PRIMARY_COLOR, PRIMARY_COLOR_PALETTE } from '@/shared/constants/colors';
import { getter } from '@/utils/data';

describe('cn', () => {
  it('junta só as classes truthy', () => {
    expect(cn('a', false, null, undefined, '', 'b')).toBe('a b');
    expect(cn()).toBe('');
  });
});

describe('realtime (pub/sub em memória)', () => {
  it('entrega o evento padrão state-changed a todos os ouvintes do canal', () => {
    const a = vi.fn();
    const b = vi.fn();
    const other = vi.fn();
    const offA = subscribe('table:ONE', a);
    const offB = subscribe('table:ONE', b);
    const offOther = subscribe('table:TWO', other);

    publish('table:ONE');

    expect(a).toHaveBeenCalledWith({ type: 'state-changed' });
    expect(b).toHaveBeenCalledWith({ type: 'state-changed' });
    expect(other).not.toHaveBeenCalled();

    offA();
    offB();
    offOther();
  });

  it('repassa o payload e para de entregar depois do unsubscribe', () => {
    const listener = vi.fn();
    const off = subscribe('table:X', listener);
    const event = { type: 'character-action', data: { character_id: 1 } };

    publish('table:X', event);
    off();
    publish('table:X', event);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(event);
  });

  it('publicar num canal sem ouvintes e desinscrever duas vezes são seguros', () => {
    const off = subscribe('table:Y', vi.fn());

    off();

    expect(() => off()).not.toThrow();
    expect(() => publish('table:ninguem')).not.toThrow();
  });

  it('mantém o canal vivo enquanto ainda houver ouvintes', () => {
    const first = vi.fn();
    const second = vi.fn();
    const offFirst = subscribe('table:Z', first);
    const offSecond = subscribe('table:Z', second);

    offFirst();
    publish('table:Z');

    expect(second).toHaveBeenCalledTimes(1);

    offSecond();
  });
});

describe('colorVariations', () => {
  it('gera a escala 50–950 com o tom base em 500', () => {
    const palette = colorVariations('#336699');

    expect(Object.keys(palette)).toEqual(['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']);
    expect(palette[500]).toBe('#336699');
    expect(PRIMARY_COLOR_PALETTE[500]).toBe(PRIMARY_COLOR);
  });

  it('clareia abaixo de 500 e escurece acima', () => {
    const palette = colorVariations('#336699');
    const luminance = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);

    expect(luminance(palette[50])).toBeGreaterThan(luminance(palette[400]));
    expect(luminance(palette[400])).toBeGreaterThan(luminance(palette[500]));
    expect(luminance(palette[600])).toBeLessThan(luminance(palette[500]));
    expect(luminance(palette[950])).toBeLessThan(luminance(palette[600]));
  });
});

describe('getter', () => {
  const obj = { a: { b: [10, 20] }, name: 'x' };

  it('lê por caminho, índice ou função', () => {
    expect(getter(obj, 'a.b.1')).toBe(20);
    expect(getter(obj, 'name')).toBe('x');
    expect(getter(obj, (o: typeof obj) => o.a.b[0])).toBe(10);
    expect(getter([5, 6], 1)).toBe(6);
  });

  it('sem hook (ou sem objeto) devolve o próprio objeto', () => {
    expect(getter(obj)).toBe(obj);
    expect(getter(null as unknown as object, 'a')).toBeNull();
  });
});
