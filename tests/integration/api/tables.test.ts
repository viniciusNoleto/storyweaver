import { describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { characters, tableZones, tables } from '@/db/schema';
import { hashMasterKey } from '@/libs/tableAuth';
import { subscribe } from '@/libs/realtime';
import { SUPPORTED_LOCALES } from '@/shared/constants/locale';
import { GET as listTables, POST as createTable } from '@/app/api/tables/route';
import { DELETE as deleteTable, GET as getTable } from '@/app/api/tables/[code]/route';
import { POST as authenticateMaster } from '@/app/api/tables/[code]/master/route';
import { cookieJar } from '../../support/cookie-jar';
import { createTableFixture, failNextDbCall, insertCharacter, insertZone, jsonRequest, rawRequest, readJson, routeParams } from '../../support/api';

describe('POST /api/tables', () => {
  it('cria a mesa com código de 6 caracteres, 1 divisão inicial e cookie do Mestre', async () => {
    const { status, body } = await readJson(await createTable(jsonRequest('POST', '/api/tables', { name: '  A Torre  ' })));

    expect(status).toBe(201);
    expect(body.success).toBe(true);
    expect(body.message['pt-br']).toBe('Mesa criada com sucesso.');
    expect(Object.keys(body.message).sort()).toEqual([...SUPPORTED_LOCALES].sort());
    expect(Object.keys(body.data).sort()).toEqual(['code', 'master_key']);
    expect(body.data.code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
    expect(body.data.master_key).toMatch(/^[0-9a-f]{32}$/);

    const [row] = await db.select().from(tables).where(eq(tables.code, body.data.code));

    expect(row.name).toBe('A Torre');
    expect(row.status).toBe('active');
    expect(row.master_key_hash).toBe(hashMasterKey(body.data.master_key));

    const zones = await db.select().from(tableZones).where(eq(tableZones.table_id, row.id));

    expect(zones).toHaveLength(1);
    expect(zones[0].position).toBe(0);

    const cookie = cookieJar.values.get(`sw_master_${body.data.code}`);

    expect(cookie?.value).toBe(body.data.master_key);
    expect(cookie?.options).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  });

  it('salva nome nulo quando o nome vem vazio, ausente ou o corpo é inválido', async () => {
    const blank = await readJson(await createTable(jsonRequest('POST', '/api/tables', { name: '   ' })));
    const invalid = await readJson(await createTable(rawRequest('POST', '/api/tables', '{nope')));

    for (const { body } of [blank, invalid]) {
      const [row] = await db.select().from(tables).where(eq(tables.code, body.data.code));

      expect(row.name).toBeNull();
    }
  });

  it('gera outro código quando o sorteado já existe', async () => {
    const existing = await createTableFixture();
    const sequence = [...existing.code, ...'ZZZZZZ'].map((char) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.indexOf(char) / 32 + 0.001);
    let call = 0;

    vi.spyOn(Math, 'random').mockImplementation(() => sequence[call++ % sequence.length]);

    const { body } = await readJson(await createTable(jsonRequest('POST', '/api/tables', {})));

    expect(body.data.code).toBe('ZZZZZZ');
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('select');

    const { status, body } = await readJson(await createTable(jsonRequest('POST', '/api/tables', {})));

    expect(status).toBe(500);
    expect(body).toMatchObject({ success: false, data: null });
  });
});

describe('GET /api/tables', () => {
  it('lista as mesas mais recentes primeiro, sem expor o hash da chave', async () => {
    const first = await createTableFixture('Primeira');

    await db.update(tables).set({ created_at: new Date('2020-01-01') }).where(eq(tables.id, first.id));

    const second = await createTableFixture('Segunda');

    const { status, body } = await readJson(await listTables());

    expect(status).toBe(200);
    expect(body.data.map((t: { code: string }) => t.code)).toEqual([second.code, first.code]);
    expect(JSON.stringify(body)).not.toContain('master_key');
    expect(Object.keys(body.data[0]).sort()).toEqual(['code', 'created_at', 'id', 'name', 'status']);
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('select');

    expect((await listTables()).status).toBe(500);
  });
});

describe('GET /api/tables/[code]', () => {
  async function seedTable() {
    const table = await createTableFixture('Vilgard');
    const secondZone = await insertZone(table.id, 1);
    const hero = await insertCharacter(table.id, table.zoneId, { name: 'Herói', hp_current: 5, hp_max: 10, extra_hp: 0, status_effects: ['preso'], has_mana: true, mana_current: 2, mana_max: 4 });
    const hidden = await insertCharacter(table.id, secondZone.id, { name: 'Espião', visible: false });
    const fallen = await insertCharacter(table.id, secondZone.id, { name: 'Caído', hp_current: 0, hp_max: 10, type: 'Monstro' });

    return { table, secondZone, hero, hidden, fallen };
  }

  it('Mestre recebe zonas ordenadas e todos os personagens com números reais', async () => {
    const { table, secondZone, hero, hidden } = await seedTable();

    const { status, body } = await readJson(await getTable(jsonRequest('GET', `/api/tables/${table.code.toLowerCase()}`), routeParams({ code: table.code.toLowerCase() })));

    expect(status).toBe(200);
    expect(body.data.table).toMatchObject({ code: table.code, name: 'Vilgard', status: 'active' });
    expect(body.data.you).toEqual({ is_master: true });
    expect(body.data.zones).toEqual([
      { id: table.zoneId, table_id: table.id, position: 0 },
      { id: secondZone.id, table_id: table.id, position: 1 },
    ]);
    expect(body.data.characters).toHaveLength(3);
    expect(body.data.characters[0]).toEqual({
      id: hero.id,
      table_id: table.id,
      name: 'Herói',
      image_url: null,
      type: 'PC',
      zone_id: table.zoneId,
      hp_current: 5,
      hp_max: 10,
      extra_hp: 0,
      status_effects: ['preso'],
      visible: true,
      has_mana: true,
      mana_current: 2,
      mana_max: 4,
      created_at: expect.any(String),
      updated_at: expect.any(String),
    });
    expect(body.data.characters.find((c: { id: number }) => c.id === hidden.id).visible).toBe(false);
  });

  it('Exibição (?view=display) omite números de vida e personagens ocultos', async () => {
    const { table, hero, fallen } = await seedTable();

    const response = await getTable(jsonRequest('GET', `/api/tables/${table.code}?view=display`), routeParams({ code: table.code }));
    const raw = await response.clone().text();
    const { body } = await readJson(response);

    expect(body.data.you).toEqual({ is_master: false });
    expect(body.data.characters.map((c: { id: number }) => c.id)).toEqual([hero.id, fallen.id]);
    expect(body.data.characters[0]).toEqual({
      id: hero.id,
      table_id: table.id,
      name: 'Herói',
      image_url: null,
      type: 'PC',
      zone_id: table.zoneId,
      hp_color: '#f1c40f',
      status_effects: ['preso'],
      is_defeated: false,
      has_mana: true,
      mana_current: 2,
      mana_max: 4,
      created_at: expect.any(String),
      updated_at: expect.any(String),
    });
    expect(body.data.characters[1]).toMatchObject({ is_defeated: true, hp_color: '#c0392b', type: 'Monstro' });

    for (const forbidden of ['hp_current', 'hp_max', 'extra_hp', '"visible"', 'master_key']) {
      expect(raw).not.toContain(forbidden);
    }
  });

  it('vida extra conta como vida restante na Exibição', async () => {
    const table = await createTableFixture();

    // (0 + 5) / (15 + 5) = 25%
    await insertCharacter(table.id, table.zoneId, { hp_current: 0, hp_max: 15, extra_hp: 5 });

    const { body } = await readJson(await getTable(jsonRequest('GET', `/api/tables/${table.code}?view=display`), routeParams({ code: table.code })));

    expect(body.data.characters[0]).toMatchObject({ is_defeated: false, hp_color: '#d97f1d' });
  });

  it('serializa datas nulas como null', async () => {
    const table = await createTableFixture();

    await insertCharacter(table.id, table.zoneId, { created_at: null, updated_at: null });

    const master = await readJson(await getTable(jsonRequest('GET', `/api/tables/${table.code}`), routeParams({ code: table.code })));
    const display = await readJson(await getTable(jsonRequest('GET', `/api/tables/${table.code}?view=display`), routeParams({ code: table.code })));

    for (const { body } of [master, display]) {
      expect(body.data.characters[0]).toMatchObject({ created_at: null, updated_at: null });
    }
  });

  it('retorna 404 para mesa inexistente (mensagem nos 3 idiomas)', async () => {
    const { status, body } = await readJson(await getTable(jsonRequest('GET', '/api/tables/NOPE00'), routeParams({ code: 'NOPE00' })));

    expect(status).toBe(404);
    expect(body).toMatchObject({ success: false, data: null, message: { 'pt-br': 'Mesa não encontrada.', 'es-mx': 'Mesa no encontrada.', 'en-us': 'Table not found.' } });
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('select');

    expect((await getTable(jsonRequest('GET', '/api/tables/X'), routeParams({ code: 'X' }))).status).toBe(500);
  });
});

describe('DELETE /api/tables/[code]', () => {
  it('apaga personagens, divisões e a mesa e avisa o canal em tempo real', async () => {
    const table = await createTableFixture();
    const other = await createTableFixture();

    await insertCharacter(table.id, table.zoneId);
    await insertCharacter(other.id, other.zoneId);

    const listener = vi.fn();
    const unsubscribe = subscribe(`table:${table.code}`, listener);

    const { status, body } = await readJson(await deleteTable(jsonRequest('DELETE', `/api/tables/${table.code}`), routeParams({ code: table.code.toLowerCase() })));

    unsubscribe();

    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, data: null });
    expect(listener).toHaveBeenCalledWith({ type: 'state-changed' });
    expect(await db.select().from(tables).where(eq(tables.id, table.id))).toHaveLength(0);
    expect(await db.select().from(tableZones).where(eq(tableZones.table_id, table.id))).toHaveLength(0);
    expect(await db.select().from(characters).where(eq(characters.table_id, table.id))).toHaveLength(0);
    expect(await db.select().from(characters).where(eq(characters.table_id, other.id))).toHaveLength(1);
  });

  it('retorna 404 para mesa inexistente', async () => {
    expect((await deleteTable(jsonRequest('DELETE', '/api/tables/NOPE00'), routeParams({ code: 'NOPE00' }))).status).toBe(404);
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('select');

    expect((await deleteTable(jsonRequest('DELETE', '/api/tables/X'), routeParams({ code: 'X' }))).status).toBe(500);
  });
});

describe('POST /api/tables/[code]/master', () => {
  it('com a chave correta, seta o cookie do Mestre e devolve a mesa pública', async () => {
    const table = await createTableFixture('Mesa');

    cookieJar.clear();

    const { status, body } = await readJson(await authenticateMaster(jsonRequest('POST', '/', { key: table.masterKey }), routeParams({ code: table.code.toLowerCase() })));

    expect(status).toBe(200);
    expect(body.data.table).toMatchObject({ id: table.id, code: table.code, name: 'Mesa' });
    expect(JSON.stringify(body)).not.toContain('master_key_hash');
    expect(cookieJar.values.get(`sw_master_${table.code}`)?.value).toBe(table.masterKey);
  });

  it('retorna 401 com a chave errada e não seta cookie', async () => {
    const table = await createTableFixture();

    cookieJar.clear();

    const { status, body } = await readJson(await authenticateMaster(jsonRequest('POST', '/', { key: 'errada' }), routeParams({ code: table.code })));

    expect(status).toBe(401);
    expect(body.message['pt-br']).toBe('Chave do Mestre inválida.');
    expect(cookieJar.values.size).toBe(0);
  });

  it('retorna 422 sem chave (ou com chave não-string / corpo inválido)', async () => {
    for (const request of [jsonRequest('POST', '/', {}), jsonRequest('POST', '/', { key: 123 }), rawRequest('POST', '/', 'xx')]) {
      expect((await authenticateMaster(request, routeParams({ code: 'ABC' }))).status).toBe(422);
    }
  });

  it('retorna 404 para mesa inexistente', async () => {
    expect((await authenticateMaster(jsonRequest('POST', '/', { key: 'k' }), routeParams({ code: 'NOPE00' }))).status).toBe(404);
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('select');

    expect((await authenticateMaster(jsonRequest('POST', '/', { key: 'k' }), routeParams({ code: 'X' }))).status).toBe(500);
  });
});
