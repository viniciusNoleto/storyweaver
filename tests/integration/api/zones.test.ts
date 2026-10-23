import { describe, expect, it, vi } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { tableZones } from '@/db/schema';
import { subscribe } from '@/libs/realtime';
import { POST as createZone } from '@/app/api/tables/[code]/zones/route';
import { DELETE as deleteZone } from '@/app/api/tables/[code]/zones/[id]/route';
import { createTableFixture, failNextDbCall, findCharacter, insertCharacter, insertZone, jsonRequest, readJson, routeParams } from '../../support/api';

async function zonesOf(tableId: number) {
  return db.select().from(tableZones).where(eq(tableZones.table_id, tableId)).orderBy(asc(tableZones.position));
}

async function remove(code: string, zoneId: number) {
  return readJson(await deleteZone(jsonRequest('DELETE', '/'), routeParams({ code, id: String(zoneId) })));
}

describe('POST /api/tables/[code]/zones', () => {
  it('cria divisões na próxima posição e publica state-changed', async () => {
    const table = await createTableFixture();
    const listener = vi.fn();
    const unsubscribe = subscribe(`table:${table.code}`, listener);

    const { status, body } = await readJson(await createZone(jsonRequest('POST', '/'), routeParams({ code: table.code.toLowerCase() })));

    unsubscribe();

    expect(status).toBe(201);
    expect(body.data).toEqual({ id: expect.any(Number), table_id: table.id, position: 1 });
    expect(body.message['pt-br']).toBe('Divisão criada com sucesso.');
    expect(listener).toHaveBeenCalledWith({ type: 'state-changed' });
  });

  it('começa na posição 0 se a mesa estiver sem divisões', async () => {
    const table = await createTableFixture();

    await db.delete(tableZones).where(eq(tableZones.table_id, table.id));

    expect((await readJson(await createZone(jsonRequest('POST', '/'), routeParams({ code: table.code })))).body.data.position).toBe(0);
  });

  it('recusa a 7ª divisão com 422', async () => {
    const table = await createTableFixture();

    for (let i = 0; i < 5; i++) await createZone(jsonRequest('POST', '/'), routeParams({ code: table.code }));

    const { status, body } = await readJson(await createZone(jsonRequest('POST', '/'), routeParams({ code: table.code })));

    expect(status).toBe(422);
    expect(body.message['pt-br']).toBe('A Mesa já tem o máximo de 6 divisões.');
    expect(await zonesOf(table.id)).toHaveLength(6);
  });

  it('retorna 404 para mesa inexistente e 500 quando o banco falha', async () => {
    expect((await createZone(jsonRequest('POST', '/'), routeParams({ code: 'NOPE00' }))).status).toBe(404);

    failNextDbCall('select');

    expect((await createZone(jsonRequest('POST', '/'), routeParams({ code: 'X' }))).status).toBe(500);
  });
});

describe('DELETE /api/tables/[code]/zones/[id]', () => {
  it('move as fichas para a divisão anterior e renumera as posições', async () => {
    const table = await createTableFixture();
    const middle = await insertZone(table.id, 1);
    const last = await insertZone(table.id, 2);
    const character = await insertCharacter(table.id, middle.id);
    const listener = vi.fn();
    const unsubscribe = subscribe(`table:${table.code}`, listener);

    const { status, body } = await remove(table.code, middle.id);

    unsubscribe();

    expect(status).toBe(200);
    expect(body.message['pt-br']).toBe('Divisão removida com sucesso.');
    expect((await findCharacter(character.id)).zone_id).toBe(table.zoneId);
    expect((await zonesOf(table.id)).map((z) => [z.id, z.position])).toEqual([[table.zoneId, 0], [last.id, 1]]);
    expect(listener).toHaveBeenCalledWith({ type: 'state-changed' });
  });

  it('ao remover a primeira divisão, as fichas vão para a seguinte', async () => {
    const table = await createTableFixture();
    const next = await insertZone(table.id, 1);
    const character = await insertCharacter(table.id, table.zoneId);

    await remove(table.code, table.zoneId);

    expect((await findCharacter(character.id)).zone_id).toBe(next.id);
    expect((await zonesOf(table.id)).map((z) => z.position)).toEqual([0]);
  });

  it('não remove a última divisão (422)', async () => {
    const table = await createTableFixture();

    const { status, body } = await remove(table.code, table.zoneId);

    expect(status).toBe(422);
    expect(body.message['pt-br']).toBe('Não é possível remover a última divisão da Mesa.');
  });

  it('retorna 404 para divisão de outra mesa, mesa inexistente, e 500 com falha do banco', async () => {
    const table = await createTableFixture();
    const other = await createTableFixture();

    expect((await remove(table.code, other.zoneId)).status).toBe(404);
    expect((await remove('NOPE00', 1)).status).toBe(404);

    failNextDbCall('select');

    expect((await remove(table.code, table.zoneId)).status).toBe(500);
  });
});
