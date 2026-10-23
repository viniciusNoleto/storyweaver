import { vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { characters, tableZones, tables } from '@/db/schema';
import { POST as createTableRoute } from '@/app/api/tables/route';

const BASE_URL = 'http://localhost';

export function jsonRequest(method: string, path: string, body?: unknown) {
  return new Request(`${BASE_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// Request com corpo que não é JSON válido — exercita o `.catch(() => ({}))` das rotas.
export function rawRequest(method: string, path: string, body: string) {
  return new Request(`${BASE_URL}${path}`, { method, body });
}

export function routeParams<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

export async function readJson<T = any>(response: Response): Promise<{ status: number; body: { success: boolean; message: Record<string, string>; data: T } }> {
  return { status: response.status, body: await response.json() };
}

export async function createTableFixture(name?: string) {
  const { body } = await readJson<{ code: string; master_key: string }>(await createTableRoute(jsonRequest('POST', '/api/tables', name ? { name } : {})));
  const [table] = await db.select().from(tables).where(eq(tables.code, body.data.code));
  const zones = await db.select().from(tableZones).where(eq(tableZones.table_id, table.id));

  return { code: table.code, id: table.id, masterKey: body.data.master_key, zoneId: zones[0].id };
}

export async function insertZone(tableId: number, position: number) {
  const [zone] = await db.insert(tableZones).values({ table_id: tableId, position, created_at: new Date() }).returning();

  return zone;
}

export async function insertCharacter(tableId: number, zoneId: number, overrides: Partial<typeof characters.$inferInsert> = {}) {
  const [character] = await db.insert(characters).values({
    table_id: tableId,
    zone_id: zoneId,
    name: 'Aldric',
    hp_current: 10,
    hp_max: 10,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  }).returning();

  return character;
}

export async function findCharacter(id: number) {
  const [character] = await db.select().from(characters).where(eq(characters.id, id));

  return character;
}

// Faz a próxima chamada do Drizzle falhar, para exercitar o ramo `catch` (500) das rotas.
export function failNextDbCall(method: 'select' | 'insert' | 'update' | 'delete' | 'transaction' = 'select') {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(db, method).mockImplementationOnce(() => {
    throw new Error('falha simulada do banco');
  });
}
