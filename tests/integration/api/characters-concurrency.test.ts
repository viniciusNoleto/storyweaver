import { describe, expect, it, vi } from 'vitest';
import { PATCH as updateCharacter } from '@/app/api/tables/[code]/characters/[id]/route';
import { createTableFixture, findCharacter, insertCharacter, insertZone, jsonRequest, routeParams } from '../../support/api';

// Edições simultâneas do mesmo personagem (ex.: duas abas do Mestre). O PATCH limita a
// vida/mana atual usando o máximo lido do banco; sem bloquear a linha, uma requisição
// pode limitar contra um máximo que outra acabou de mudar e quebrar `atual <= máximo`.
function patch(code: string, id: number, body: Record<string, unknown>) {
  return updateCharacter(jsonRequest('PATCH', '/', body), routeParams({ code, id: String(id) }));
}

// Várias fichas, cada uma recebendo duas edições ao mesmo tempo: aumenta a chance de a
// corrida aparecer em toda execução, sem depender de sorte com uma ficha só.
async function raceOnManyCharacters(
  overrides: Parameters<typeof insertCharacter>[2],
  edits: [Record<string, unknown>, Record<string, unknown>],
) {
  const table = await createTableFixture();
  const characters = await Promise.all(Array.from({ length: 15 }, () => insertCharacter(table.id, table.zoneId, overrides)));

  const responses = await Promise.all(characters.flatMap((c) => edits.map((body) => patch(table.code, c.id, body))));

  expect(responses.map((r) => r.status)).toEqual(Array(30).fill(200));

  return Promise.all(characters.map((c) => findCharacter(c.id)));
}

describe('PATCH .../characters/[id] — edições simultâneas no mesmo personagem', () => {
  it('reduzir a vida máxima e mudar a vida atual ao mesmo tempo nunca deixa atual > máxima', async () => {
    // Em qualquer ordem serial o resultado é máx. 5 / atual 5.
    const results = await raceOnManyCharacters({ hp_current: 10, hp_max: 10 }, [{ hp_max: 5 }, { hp_current: 8 }]);

    for (const character of results) expect(character).toMatchObject({ hp_max: 5, hp_current: 5 });
  });

  it('reduzir a mana máxima e mudar a mana atual ao mesmo tempo nunca deixa atual > máxima', async () => {
    const results = await raceOnManyCharacters({ has_mana: true, mana_current: 10, mana_max: 10 }, [{ mana_max: 3 }, { mana_current: 9 }]);

    for (const character of results) expect(character).toMatchObject({ mana_max: 3, mana_current: 3 });
  });

  it('campos diferentes editados ao mesmo tempo são todos preservados', async () => {
    const table = await createTableFixture();
    const zone = await insertZone(table.id, 1);
    const character = await insertCharacter(table.id, table.zoneId, { name: 'Antigo', visible: true });

    await Promise.all([
      patch(table.code, character.id, { name: 'Novo' }),
      patch(table.code, character.id, { visible: false }),
      patch(table.code, character.id, { zone_id: zone.id }),
      patch(table.code, character.id, { status_effects: ['preso'] }),
      patch(table.code, character.id, { extra_hp: 7 }),
    ]);

    expect(await findCharacter(character.id)).toMatchObject({ name: 'Novo', visible: false, zone_id: zone.id, status_effects: ['preso'], extra_hp: 7 });
  });

  it('edição e ação de dano simultâneas: o dano não é desfeito por um PATCH que leu antes', async () => {
    const { POST: applyAction } = await import('@/app/api/tables/[code]/characters/[id]/actions/route');
    const table = await createTableFixture();
    const characters = await Promise.all(Array.from({ length: 15 }, () => insertCharacter(table.id, table.zoneId, { hp_current: 10, hp_max: 10 })));

    // O PATCH só muda a vida máxima, mas regrava a vida atual limitada a partir do valor
    // que leu — se tiver lido antes do dano, apaga o dano.
    await Promise.all(characters.flatMap((c) => [
      patch(table.code, c.id, { hp_max: 20 }),
      applyAction(jsonRequest('POST', '/', { type: 'damage', amount: 4 }), routeParams({ code: table.code, id: String(c.id) })),
    ]));

    for (const c of characters) expect(await findCharacter(c.id)).toMatchObject({ hp_max: 20, hp_current: 6 });
  });

  it('erro no meio da transação desfaz tudo e responde 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const table = await createTableFixture();
    const character = await insertCharacter(table.id, table.zoneId, { name: 'Intacto' });
    const { db } = await import('@/libs/db');

    vi.spyOn(db, 'transaction').mockImplementationOnce(async (fn) => db.transaction.call(db, async (tx) => {
      await fn(tx);
      throw new Error('falha depois de gravar');
    }) as never);

    const response = await patch(table.code, character.id, { name: 'Alterado' });

    expect(response.status).toBe(500);
    expect((await findCharacter(character.id)).name).toBe('Intacto');
  });
});
