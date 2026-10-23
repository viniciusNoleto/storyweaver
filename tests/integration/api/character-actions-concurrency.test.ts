import { describe, expect, it, vi } from 'vitest';
import { POST as applyAction } from '@/app/api/tables/[code]/characters/[id]/actions/route';
import { createTableFixture, findCharacter, insertCharacter, jsonRequest, readJson, routeParams } from '../../support/api';

// Várias ações chegando ao mesmo tempo (ex.: duas abas do Mestre, ou cliques rápidos em
// cristais). Cada requisição lê o personagem e grava o resultado; sem bloquear a linha,
// duas leituras simultâneas veem o mesmo valor e uma escrita apaga a outra.
function fire(code: string, id: number, actions: Array<{ type: string; amount: number }>) {
  return Promise.all(actions.map((body) => applyAction(jsonRequest('POST', '/', body), routeParams({ code, id: String(id) }))));
}

async function setup(overrides: Parameters<typeof insertCharacter>[2] = {}) {
  const table = await createTableFixture();
  const character = await insertCharacter(table.id, table.zoneId, overrides);

  return { table, character };
}

describe('POST .../actions — ações simultâneas no mesmo personagem', () => {
  it('nenhum dano se perde', async () => {
    const { table, character } = await setup({ hp_current: 100, hp_max: 100 });

    const responses = await fire(table.code, character.id, Array.from({ length: 10 }, () => ({ type: 'damage', amount: 3 })));

    expect(responses.map((r) => r.status)).toEqual(Array(10).fill(200));
    expect((await findCharacter(character.id)).hp_current).toBe(70);
  });

  it('dano simultâneo consome a vida extra uma única vez', async () => {
    const { table, character } = await setup({ hp_current: 50, hp_max: 50, extra_hp: 10 });

    await fire(table.code, character.id, Array.from({ length: 5 }, () => ({ type: 'damage', amount: 4 })));

    // 20 de dano: 10 absorvidos pela vida extra, 10 da vida normal.
    expect(await findCharacter(character.id)).toMatchObject({ extra_hp: 0, hp_current: 40 });
  });

  it('gastos e restaurações de mana se somam', async () => {
    const { table, character } = await setup({ has_mana: true, mana_current: 10, mana_max: 20 });

    await fire(table.code, character.id, [
      ...Array.from({ length: 6 }, () => ({ type: 'mana-spend', amount: 1 })),
      ...Array.from({ length: 3 }, () => ({ type: 'mana-restore', amount: 2 })),
    ]);

    expect((await findCharacter(character.id)).mana_current).toBe(10);
  });

  it('tipos diferentes de ação misturados chegam no resultado esperado', async () => {
    const { table, character } = await setup({ hp_current: 30, hp_max: 40, extra_hp: 0 });

    await fire(table.code, character.id, [
      { type: 'extra-add', amount: 5 },
      { type: 'heal', amount: 4 },
      { type: 'extra-add', amount: 5 },
      { type: 'heal', amount: 4 },
    ]);

    expect(await findCharacter(character.id)).toMatchObject({ extra_hp: 10, hp_current: 38 });
  });

  it('cada resposta devolve um estado intermediário real (valores distintos, em sequência)', async () => {
    const { table, character } = await setup({ hp_current: 20, hp_max: 20 });

    const responses = await fire(table.code, character.id, Array.from({ length: 5 }, () => ({ type: 'damage', amount: 2 })));
    const hpAfterEach = await Promise.all(responses.map(async (r) => (await readJson(r)).body.data.hp_current));

    expect([...hpAfterEach].sort((a, b) => b - a)).toEqual([18, 16, 14, 12, 10]);
  });

  it('ações em personagens diferentes não se bloqueiam nem se misturam', async () => {
    const { table, character } = await setup({ hp_current: 10, hp_max: 10 });
    const other = await insertCharacter(table.id, table.zoneId, { hp_current: 10, hp_max: 10 });

    await Promise.all([
      fire(table.code, character.id, Array.from({ length: 4 }, () => ({ type: 'damage', amount: 1 }))),
      fire(table.code, other.id, Array.from({ length: 4 }, () => ({ type: 'damage', amount: 2 }))),
    ]);

    expect((await findCharacter(character.id)).hp_current).toBe(6);
    expect((await findCharacter(other.id)).hp_current).toBe(2);
  });

  it('erro no meio da transação desfaz tudo e responde 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { table, character } = await setup({ hp_current: 10, hp_max: 10 });
    const { db } = await import('@/libs/db');

    vi.spyOn(db, 'transaction').mockImplementationOnce(async (fn) => db.transaction.call(db, async (tx) => {
      await fn(tx);
      throw new Error('falha depois de gravar');
    }) as never);

    const response = await applyAction(jsonRequest('POST', '/', { type: 'damage', amount: 4 }), routeParams({ code: table.code, id: String(character.id) }));

    expect(response.status).toBe(500);
    expect((await findCharacter(character.id)).hp_current).toBe(10);
  });
});
