import { describe, expect, it, vi } from 'vitest';
import { subscribe } from '@/libs/realtime';
import { POST as createCharacter } from '@/app/api/tables/[code]/characters/route';
import { DELETE as deleteCharacter, PATCH as updateCharacter } from '@/app/api/tables/[code]/characters/[id]/route';
import { db } from '@/libs/db';
import { tableZones } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { createTableFixture, failNextDbCall, findCharacter, insertCharacter, insertZone, jsonRequest, rawRequest, readJson, routeParams } from '../../support/api';

function listen(code: string) {
  const listener = vi.fn();
  const unsubscribe = subscribe(`table:${code}`, listener);

  return { listener, unsubscribe };
}

describe('POST /api/tables/[code]/characters', () => {
  it('cria com valores padrão na primeira divisão e publica state-changed', async () => {
    const table = await createTableFixture();

    await insertZone(table.id, 1);

    const { listener, unsubscribe } = listen(table.code);
    const { status, body } = await readJson(await createCharacter(jsonRequest('POST', '/', { name: '  Aldric  ' }), routeParams({ code: table.code.toLowerCase() })));

    unsubscribe();

    expect(status).toBe(201);
    expect(body.message['pt-br']).toBe('Personagem criado com sucesso.');
    expect(body.data).toEqual({
      id: expect.any(Number),
      table_id: table.id,
      name: 'Aldric',
      image_url: null,
      type: 'PC',
      zone_id: table.zoneId,
      hp_current: 0,
      hp_max: 1,
      extra_hp: 0,
      status_effects: [],
      visible: true,
      has_mana: false,
      mana_current: 0,
      mana_max: 0,
      created_at: expect.any(String),
      updated_at: expect.any(String),
    });
    expect(listener).toHaveBeenCalledWith({ type: 'state-changed' });
  });

  it('aceita todos os campos, filtra condições inválidas e clampa mana/vida extra', async () => {
    const table = await createTableFixture();

    const { body } = await readJson(await createCharacter(jsonRequest('POST', '/', {
      name: 'Goblin',
      image_url: '/uploads/characters/x.png',
      type: 'Monstro',
      hp_current: 4,
      hp_max: 8,
      extra_hp: -3,
      status_effects: ['preso', 'voando', 42, 'dormindo'],
      visible: false,
      has_mana: true,
      mana_max: 3,
      mana_current: 9,
    }), routeParams({ code: table.code })));

    expect(body.data).toMatchObject({
      image_url: '/uploads/characters/x.png',
      type: 'Monstro',
      hp_current: 4,
      hp_max: 8,
      extra_hp: 0,
      status_effects: ['preso', 'dormindo'],
      visible: false,
      has_mana: true,
      mana_max: 3,
      mana_current: 3,
    });
  });

  it('ignora tipo desconhecido, condições não-array e mana atual negativa', async () => {
    const table = await createTableFixture();

    const { body } = await readJson(await createCharacter(jsonRequest('POST', '/', { name: 'X', type: 'Dragão', status_effects: 'preso', extra_hp: 7, mana_max: 5, mana_current: -2 }), routeParams({ code: table.code })));

    expect(body.data).toMatchObject({ type: 'PC', status_effects: [], extra_hp: 7, mana_current: 0, mana_max: 5 });
  });

  it('retorna 422 sem nome (vazio, ausente ou corpo inválido)', async () => {
    const table = await createTableFixture();

    for (const request of [jsonRequest('POST', '/', { name: '   ' }), jsonRequest('POST', '/', {}), rawRequest('POST', '/', '{')]) {
      const { status, body } = await readJson(await createCharacter(request, routeParams({ code: table.code })));

      expect(status).toBe(422);
      expect(body.message['pt-br']).toBe('Informe o nome do personagem.');
    }
  });

  it('retorna 422 se a mesa não tem nenhuma divisão', async () => {
    const table = await createTableFixture();

    await db.delete(tableZones).where(eq(tableZones.table_id, table.id));

    const { status, body } = await readJson(await createCharacter(jsonRequest('POST', '/', { name: 'X' }), routeParams({ code: table.code })));

    expect(status).toBe(422);
    expect(body.message['pt-br']).toBe('A Mesa não tem nenhuma divisão.');
  });

  it('retorna 404 para mesa inexistente e 500 quando o banco falha', async () => {
    expect((await createCharacter(jsonRequest('POST', '/', { name: 'X' }), routeParams({ code: 'NOPE00' }))).status).toBe(404);

    failNextDbCall('select');

    expect((await createCharacter(jsonRequest('POST', '/', { name: 'X' }), routeParams({ code: 'NOPE00' }))).status).toBe(500);
  });
});

describe('PATCH /api/tables/[code]/characters/[id]', () => {
  async function patch(code: string, id: number, body: unknown) {
    return readJson(await updateCharacter(jsonRequest('PATCH', '/', body), routeParams({ code, id: String(id) })));
  }

  it('atualiza só os campos enviados', async () => {
    const table = await createTableFixture();
    const character = await insertCharacter(table.id, table.zoneId, { name: 'Antigo', image_url: '/a.png' });

    const { status, body } = await patch(table.code, character.id, { name: '  Novo  ', type: 'NPC', visible: false, extra_hp: 4 });

    expect(status).toBe(200);
    expect(body.message['pt-br']).toBe('Personagem atualizado com sucesso.');
    expect(body.data).toMatchObject({ name: 'Novo', type: 'NPC', visible: false, extra_hp: 4, image_url: '/a.png', hp_current: 10 });
  });

  it('ignora nome vazio e tipo inválido; image_url não-string vira null; vida extra negativa vira 0', async () => {
    const table = await createTableFixture();
    const character = await insertCharacter(table.id, table.zoneId, { name: 'Fica', image_url: '/a.png', extra_hp: 3 });

    const { body } = await patch(table.code, character.id, { name: '  ', type: 'Dragão', image_url: 5, extra_hp: -10 });

    expect(body.data).toMatchObject({ name: 'Fica', type: 'PC', image_url: null, extra_hp: 0 });
  });

  it('move para outra divisão da mesma mesa e recusa divisão de outra mesa', async () => {
    const table = await createTableFixture();
    const other = await createTableFixture();
    const zone = await insertZone(table.id, 1);
    const character = await insertCharacter(table.id, table.zoneId);

    expect((await patch(table.code, character.id, { zone_id: zone.id })).body.data.zone_id).toBe(zone.id);

    const { status, body } = await patch(table.code, character.id, { zone_id: other.zoneId });

    expect(status).toBe(422);
    expect(body.message['pt-br']).toBe('Divisão inválida.');
    expect((await findCharacter(character.id)).zone_id).toBe(zone.id);
  });

  it('clampa vida atual entre 0 e a vida máxima resultante', async () => {
    const table = await createTableFixture();
    const character = await insertCharacter(table.id, table.zoneId, { hp_current: 8, hp_max: 10 });

    expect((await patch(table.code, character.id, { hp_max: 5 })).body.data).toMatchObject({ hp_max: 5, hp_current: 5 });
    expect((await patch(table.code, character.id, { hp_current: 99 })).body.data).toMatchObject({ hp_max: 5, hp_current: 5 });
    expect((await patch(table.code, character.id, { hp_current: -4 })).body.data.hp_current).toBe(0);
    expect((await patch(table.code, character.id, { hp_max: -1, hp_current: 3 })).body.data).toMatchObject({ hp_max: -1, hp_current: 0 });
  });

  it('clampa mana e liga has_mana quando mana máxima passa a ser positiva', async () => {
    const table = await createTableFixture();
    const character = await insertCharacter(table.id, table.zoneId);

    expect((await patch(table.code, character.id, { mana_max: 4, mana_current: 10 })).body.data).toMatchObject({ has_mana: true, mana_max: 4, mana_current: 4 });
    expect((await patch(table.code, character.id, { mana_current: -1 })).body.data.mana_current).toBe(0);
    expect((await patch(table.code, character.id, { mana_max: 6, has_mana: false })).body.data).toMatchObject({ has_mana: false, mana_max: 6 });
    expect((await patch(table.code, character.id, { mana_max: 0 })).body.data).toMatchObject({ has_mana: false, mana_max: 0, mana_current: 0 });
    expect((await patch(table.code, character.id, { mana_max: -2 })).body.data.mana_current).toBe(0);
    expect((await patch(table.code, character.id, { has_mana: true })).body.data.has_mana).toBe(true);
  });

  it('condições: filtra inválidas e, com personagem de origem, publica character-action "estado"', async () => {
    const table = await createTableFixture();
    const source = await insertCharacter(table.id, table.zoneId);
    const target = await insertCharacter(table.id, table.zoneId);
    const { listener, unsubscribe } = listen(table.code);

    const self = await patch(table.code, target.id, { status_effects: ['sangrando', 'xx'] });

    expect(self.body.data.status_effects).toEqual(['sangrando']);
    expect(listener).toHaveBeenLastCalledWith({ type: 'state-changed' });

    await patch(table.code, target.id, { status_effects: ['envenenado'], source_character_id: source.id });

    unsubscribe();

    expect(listener).toHaveBeenLastCalledWith({
      type: 'character-action',
      data: { character_id: target.id, action: 'estado', source_character_id: source.id },
    });
  });

  it('retorna 404 para mesa ou personagem inexistente (inclusive de outra mesa)', async () => {
    const table = await createTableFixture();
    const other = await createTableFixture();
    const foreign = await insertCharacter(other.id, other.zoneId);

    const noTable = await patch('NOPE00', 1, {});
    const noCharacter = await patch(table.code, foreign.id, { name: 'hack' });

    expect(noTable.status).toBe(404);
    expect(noTable.body.message['pt-br']).toBe('Mesa não encontrada.');
    expect(noCharacter.status).toBe(404);
    expect(noCharacter.body.message['pt-br']).toBe('Personagem não encontrado.');
    expect((await findCharacter(foreign.id)).name).toBe('Aldric');
  });

  it('aceita corpo inválido sem alterar nada e retorna 500 quando o banco falha', async () => {
    const table = await createTableFixture();
    const character = await insertCharacter(table.id, table.zoneId);

    const { status } = await readJson(await updateCharacter(rawRequest('PATCH', '/', 'not json'), routeParams({ code: table.code, id: String(character.id) })));

    expect(status).toBe(200);

    failNextDbCall('select');

    expect((await patch(table.code, character.id, {})).status).toBe(500);
  });
});

describe('DELETE /api/tables/[code]/characters/[id]', () => {
  it('remove o personagem da mesa e publica state-changed', async () => {
    const table = await createTableFixture();
    const character = await insertCharacter(table.id, table.zoneId);
    const { listener, unsubscribe } = listen(table.code);

    const { status, body } = await readJson(await deleteCharacter(jsonRequest('DELETE', '/'), routeParams({ code: table.code, id: String(character.id) })));

    unsubscribe();

    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, data: null, message: { 'pt-br': 'Personagem removido com sucesso.' } });
    expect(await findCharacter(character.id)).toBeUndefined();
    expect(listener).toHaveBeenCalledWith({ type: 'state-changed' });
  });

  it('não remove personagem de outra mesa (404), 404 sem mesa, 500 com falha do banco', async () => {
    const table = await createTableFixture();
    const other = await createTableFixture();
    const foreign = await insertCharacter(other.id, other.zoneId);

    expect((await deleteCharacter(jsonRequest('DELETE', '/'), routeParams({ code: table.code, id: String(foreign.id) }))).status).toBe(404);
    expect(await findCharacter(foreign.id)).toBeDefined();
    expect((await deleteCharacter(jsonRequest('DELETE', '/'), routeParams({ code: 'NOPE00', id: '1' }))).status).toBe(404);

    failNextDbCall('select');

    expect((await deleteCharacter(jsonRequest('DELETE', '/'), routeParams({ code: table.code, id: '1' }))).status).toBe(500);
  });
});
