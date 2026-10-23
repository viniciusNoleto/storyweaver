import { describe, expect, it, vi } from 'vitest';
import { subscribe } from '@/libs/realtime';
import { POST as applyAction } from '@/app/api/tables/[code]/characters/[id]/actions/route';
import { createTableFixture, failNextDbCall, insertCharacter, jsonRequest, rawRequest, readJson, routeParams } from '../../support/api';

async function act(code: string, id: number, body: unknown) {
  return readJson(await applyAction(jsonRequest('POST', '/', body), routeParams({ code, id: String(id) })));
}

async function setup(overrides: Parameters<typeof insertCharacter>[2] = {}) {
  const table = await createTableFixture();
  const character = await insertCharacter(table.id, table.zoneId, { hp_current: 20, hp_max: 30, ...overrides });

  return { table, character };
}

describe('POST /api/tables/[code]/characters/[id]/actions', () => {
  it('dano abate primeiro a vida extra e só o excedente da vida normal', async () => {
    const { table, character } = await setup({ extra_hp: 10 });

    const absorbed = await act(table.code, character.id, { type: 'damage', amount: 4 });

    expect(absorbed.status).toBe(200);
    expect(absorbed.body.message['pt-br']).toBe('Dano aplicado com sucesso.');
    expect(absorbed.body.data).toMatchObject({ extra_hp: 6, hp_current: 20 });

    expect((await act(table.code, character.id, { type: 'damage', amount: 10 })).body.data).toMatchObject({ extra_hp: 0, hp_current: 16 });
    expect((await act(table.code, character.id, { type: 'damage', amount: 999 })).body.data).toMatchObject({ extra_hp: 0, hp_current: 0 });
  });

  it('cura soma na vida normal até o máximo, sem mexer na vida extra', async () => {
    const { table, character } = await setup({ extra_hp: 2 });

    expect((await act(table.code, character.id, { type: 'heal', amount: 5 })).body.data).toMatchObject({ hp_current: 25, extra_hp: 2 });

    const capped = await act(table.code, character.id, { type: 'heal', amount: 999 });

    expect(capped.body.message['pt-br']).toBe('Cura aplicada com sucesso.');
    expect(capped.body.data.hp_current).toBe(30);
  });

  it('vida extra: adicionar não tem teto, remover não passa de zero', async () => {
    const { table, character } = await setup();

    const added = await act(table.code, character.id, { type: 'extra-add', amount: 500 });

    expect(added.body.data.extra_hp).toBe(500);
    expect(added.body.message['pt-br']).toBe('Vida extra adicionada com sucesso.');

    const removed = await act(table.code, character.id, { type: 'extra-remove', amount: 600 });

    expect(removed.body.data.extra_hp).toBe(0);
    expect(removed.body.message['pt-br']).toBe('Vida extra removida com sucesso.');
  });

  it('mana: gastar/restaurar clampa entre 0 e a mana máxima', async () => {
    const { table, character } = await setup({ has_mana: true, mana_current: 2, mana_max: 5 });

    const spent = await act(table.code, character.id, { type: 'mana-spend', amount: 9 });

    expect(spent.body.data.mana_current).toBe(0);
    expect(spent.body.message['pt-br']).toBe('Mana gasta com sucesso.');

    const restored = await act(table.code, character.id, { type: 'mana-restore', amount: 9 });

    expect(restored.body.data.mana_current).toBe(5);
    expect(restored.body.message['pt-br']).toBe('Mana restaurada com sucesso.');
  });

  it('mana: retorna 422 para personagem sem mana', async () => {
    const { table, character } = await setup({ has_mana: false });

    const { status, body } = await act(table.code, character.id, { type: 'mana-spend', amount: 1 });

    expect(status).toBe(422);
    expect(body.message['pt-br']).toBe('Este personagem não tem mana.');
  });

  it('publica character-action só com id, ação e origem — nenhum número de jogo', async () => {
    const { table, character } = await setup();
    const listener = vi.fn();
    const unsubscribe = subscribe(`table:${table.code}`, listener);

    await act(table.code, character.id, { type: 'damage', amount: 3, source_character_id: 77 });
    await act(table.code, character.id, { type: 'heal', amount: 1, source_character_id: 'x' });

    unsubscribe();

    expect(listener).toHaveBeenNthCalledWith(1, { type: 'character-action', data: { character_id: character.id, action: 'damage', source_character_id: 77 } });
    expect(listener).toHaveBeenNthCalledWith(2, { type: 'character-action', data: { character_id: character.id, action: 'heal', source_character_id: null } });
  });

  it.each([
    [{ type: 'explode', amount: 1 }],
    [{ type: 'damage', amount: 0 }],
    [{ type: 'damage', amount: -3 }],
    [{ type: 'damage', amount: '5' }],
    [{ type: 'damage', amount: Infinity }],
    [{}],
  ])('retorna 422 para payload inválido %j', async (payload) => {
    const { table, character } = await setup();

    const { status, body } = await act(table.code, character.id, payload);

    expect(status).toBe(422);
    expect(body.success).toBe(false);
  });

  it('corpo não-JSON também é 422', async () => {
    const { table, character } = await setup();

    expect((await applyAction(rawRequest('POST', '/', '{'), routeParams({ code: table.code, id: String(character.id) }))).status).toBe(422);
  });

  it('retorna 404 para mesa inexistente e para personagem de outra mesa', async () => {
    const { table } = await setup();
    const other = await setup();

    expect((await act('NOPE00', 1, { type: 'damage', amount: 1 })).status).toBe(404);

    const { status, body } = await act(table.code, other.character.id, { type: 'damage', amount: 1 });

    expect(status).toBe(404);
    expect(body.message['pt-br']).toBe('Personagem não encontrado.');
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('select');

    expect((await act('X', 1, { type: 'damage', amount: 1 })).status).toBe(500);
  });
});
