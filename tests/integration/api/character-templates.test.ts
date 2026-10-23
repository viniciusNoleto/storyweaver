import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/libs/db';
import { characterTemplates } from '@/db/schema';
import { GET as listTemplates, POST as createTemplate } from '@/app/api/character-templates/route';
import { DELETE as deleteTemplate } from '@/app/api/character-templates/[id]/route';
import { failNextDbCall, jsonRequest, rawRequest, readJson, routeParams } from '../../support/api';

async function create(body: unknown) {
  return readJson(await createTemplate(jsonRequest('POST', '/api/character-templates', body)));
}

describe('POST /api/character-templates', () => {
  it('cria com padrões (kind character, vida 1, sem mana)', async () => {
    const { status, body } = await create({ name: '  Aldric  ' });

    expect(status).toBe(201);
    expect(body.message['pt-br']).toBe('Personagem salvo para reutilização futura.');
    expect(body.data).toMatchObject({ kind: 'character', name: 'Aldric', image_url: null, hp_max: 1, has_mana: false, mana_max: 0 });
  });

  it('aceita todos os campos e só reconhece "npc" como kind alternativo', async () => {
    const npc = await create({ name: 'Taverneiro', kind: 'npc', image_url: '/x.png', hp_max: 12, has_mana: true, mana_max: 3 });
    const fallback = await create({ name: 'Y', kind: 'dragao', image_url: 9, hp_max: '5', has_mana: 'sim', mana_max: null });

    expect(npc.body.data).toMatchObject({ kind: 'npc', image_url: '/x.png', hp_max: 12, has_mana: true, mana_max: 3 });
    expect(fallback.body.data).toMatchObject({ kind: 'character', image_url: null, hp_max: 1, has_mana: false, mana_max: 0 });
  });

  it('retorna 422 sem nome, inclusive com corpo inválido', async () => {
    for (const request of [jsonRequest('POST', '/', { name: ' ' }), rawRequest('POST', '/', 'x')]) {
      const { status, body } = await readJson(await createTemplate(request));

      expect(status).toBe(422);
      expect(body.message['pt-br']).toBe('Informe o nome do personagem.');
    }
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('insert');

    expect((await create({ name: 'X' })).status).toBe(500);
  });
});

describe('GET /api/character-templates', () => {
  it('lista os mais recentes primeiro e filtra por kind', async () => {
    const old = await create({ name: 'Velho' });

    await db.update(characterTemplates).set({ created_at: new Date('2020-01-01') }).where(eq(characterTemplates.id, old.body.data.id));

    await create({ name: 'Novo' });
    await create({ name: 'NPC', kind: 'npc' });

    const all = await readJson(await listTemplates(jsonRequest('GET', '/api/character-templates')));
    const onlyCharacters = await readJson(await listTemplates(jsonRequest('GET', '/api/character-templates?kind=character')));

    expect(all.body.data.map((t: { name: string }) => t.name)).toEqual(['NPC', 'Novo', 'Velho']);
    expect(onlyCharacters.body.data.map((t: { name: string }) => t.name)).toEqual(['Novo', 'Velho']);
  });

  it('retorna 500 quando o banco falha', async () => {
    failNextDbCall('select');

    expect((await listTemplates(jsonRequest('GET', '/api/character-templates'))).status).toBe(500);
  });
});

describe('DELETE /api/character-templates/[id]', () => {
  it('remove o template; 404 se não existir; 500 com falha do banco', async () => {
    const { body: created } = await create({ name: 'Some' });

    const removed = await readJson(await deleteTemplate(jsonRequest('DELETE', '/'), routeParams({ id: String(created.data.id) })));

    expect(removed.status).toBe(200);
    expect(removed.body.message['pt-br']).toBe('Personagem salvo removido.');
    expect(await db.select().from(characterTemplates)).toHaveLength(0);

    expect((await deleteTemplate(jsonRequest('DELETE', '/'), routeParams({ id: String(created.data.id) }))).status).toBe(404);

    failNextDbCall('delete');

    expect((await deleteTemplate(jsonRequest('DELETE', '/'), routeParams({ id: '1' }))).status).toBe(500);
  });
});
