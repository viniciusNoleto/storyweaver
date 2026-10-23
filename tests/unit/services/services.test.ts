import { beforeEach, describe, expect, it, vi } from 'vitest';

const ofetch = vi.hoisted(() => vi.fn());

vi.mock('ofetch', () => ({ ofetch }));

const { appClient } = await import('@/utils/app-client');
const { authenticateMasterService } = await import('@/resources/table/services/authenticateMaster');
const { createTableService } = await import('@/resources/table/services/createTable');
const { createZoneService } = await import('@/resources/table/services/createZone');
const { deleteTableService } = await import('@/resources/table/services/deleteTable');
const { deleteZoneService } = await import('@/resources/table/services/deleteZone');
const { getTableService, GET_TABLE_KEY } = await import('@/resources/table/services/getTable');
const { getTablesService, GET_TABLES_KEY } = await import('@/resources/table/services/getTables');
const { applyCharacterActionService } = await import('@/resources/character/services/applyCharacterAction');
const { createCharacterService } = await import('@/resources/character/services/createCharacter');
const { createCharacterTemplateService } = await import('@/resources/character/services/createCharacterTemplate');
const { deleteCharacterService } = await import('@/resources/character/services/deleteCharacter');
const { deleteCharacterTemplateService } = await import('@/resources/character/services/deleteCharacterTemplate');
const { getCharacterTemplatesService, GET_CHARACTER_TEMPLATES_KEY } = await import('@/resources/character/services/getCharacterTemplates');
const { updateCharacterService } = await import('@/resources/character/services/updateCharacter');
const { uploadCharacterImageService } = await import('@/resources/character/services/uploadCharacterImage');

const RESPONSE = { success: true, message: { 'pt-br': 'ok', 'es-mx': 'ok', 'en-us': 'ok' }, data: { id: 1 } };

beforeEach(() => {
  ofetch.mockReset();
  ofetch.mockResolvedValue(RESPONSE);
});

describe('appClient', () => {
  it.each(['get', 'post', 'put', 'patch', 'delete'] as const)('%s usa o método HTTP certo e devolve o envelope', async (method) => {
    const result = await appClient[method]('/api/x', { body: { a: 1 } });

    expect(result).toBe(RESPONSE);
    expect(ofetch).toHaveBeenCalledWith('/api/x', { body: { a: 1 }, method: method.toUpperCase() });
  });

  it('get e delete funcionam sem opções', async () => {
    await appClient.get('/a');
    await appClient.delete('/b');

    expect(ofetch).toHaveBeenNthCalledWith(1, '/a', { method: 'GET' });
    expect(ofetch).toHaveBeenNthCalledWith(2, '/b', { method: 'DELETE' });
  });

  it('propaga o erro do ofetch', async () => {
    ofetch.mockRejectedValueOnce(new Error('404'));

    await expect(appClient.get('/a')).rejects.toThrow('404');
  });
});

describe('services de mesa', () => {
  const signal = new AbortController().signal;

  it.each([
    ['getTablesService', () => getTablesService({ signal }), '/api/tables', { method: 'GET', signal }],
    ['getTableService (Mestre)', () => getTableService({ signal, code: 'ABC' }), '/api/tables/ABC', { method: 'GET', signal }],
    ['getTableService (Exibição)', () => getTableService({ signal, code: 'ABC', forceDisplay: true }), '/api/tables/ABC?view=display', { method: 'GET', signal }],
    ['createTableService', () => createTableService({ body: { name: 'M' } }), '/api/tables', { method: 'POST', body: { name: 'M' } }],
    ['authenticateMasterService', () => authenticateMasterService({ code: 'ABC', body: { key: 'k' } }), '/api/tables/ABC/master', { method: 'POST', body: { key: 'k' } }],
    ['deleteTableService', () => deleteTableService({ code: 'ABC' }), '/api/tables/ABC', { method: 'DELETE', body: {} }],
    ['createZoneService', () => createZoneService({ code: 'ABC' }), '/api/tables/ABC/zones', { method: 'POST', body: {} }],
    ['deleteZoneService', () => deleteZoneService({ code: 'ABC', zoneId: 4 }), '/api/tables/ABC/zones/4', { method: 'DELETE', body: {} }],
  ])('%s', async (_name, call, url, options) => {
    await call();

    expect(ofetch).toHaveBeenCalledWith(url, options);
  });

  it('query keys separam Mestre e Exibição no cache', () => {
    expect(GET_TABLES_KEY).toEqual(['get-tables']);
    expect(GET_TABLE_KEY('ABC')).toEqual(['get-table', 'ABC', 'auto']);
    expect(GET_TABLE_KEY('ABC', true)).toEqual(['get-table', 'ABC', 'display']);
  });
});

describe('services de personagem', () => {
  it.each([
    ['createCharacterService', () => createCharacterService({ code: 'ABC', body: { name: 'A' } }), '/api/tables/ABC/characters', { method: 'POST', body: { name: 'A' } }],
    ['updateCharacterService', () => updateCharacterService({ code: 'ABC', characterId: 3, body: { visible: false } }), '/api/tables/ABC/characters/3', { method: 'PATCH', body: { visible: false } }],
    ['deleteCharacterService', () => deleteCharacterService({ code: 'ABC', characterId: 3 }), '/api/tables/ABC/characters/3', { method: 'DELETE', body: {} }],
    ['applyCharacterActionService', () => applyCharacterActionService({ code: 'ABC', characterId: 3, body: { type: 'heal', amount: 2 } }), '/api/tables/ABC/characters/3/actions', { method: 'POST', body: { type: 'heal', amount: 2 } }],
    ['createCharacterTemplateService', () => createCharacterTemplateService({ body: { kind: 'npc', name: 'N' } }), '/api/character-templates', { method: 'POST', body: { kind: 'npc', name: 'N' } }],
    ['deleteCharacterTemplateService', () => deleteCharacterTemplateService({ templateId: 9 }), '/api/character-templates/9', { method: 'DELETE', body: {} }],
    ['getCharacterTemplatesService', () => getCharacterTemplatesService({ kind: 'character' }), '/api/character-templates?kind=character', { method: 'GET', signal: undefined }],
  ])('%s', async (_name, call, url, options) => {
    await call();

    expect(ofetch).toHaveBeenCalledWith(url, options);
  });

  it('getCharacterTemplates usa uma query key por tipo', () => {
    expect(GET_CHARACTER_TEMPLATES_KEY('npc')).toEqual(['get-character-templates', 'npc']);
  });

  it('uploadCharacterImageService envia o arquivo como multipart no campo "file"', async () => {
    const file = new File(['x'], 'r.png', { type: 'image/png' });

    await uploadCharacterImageService({ file });

    const [url, options] = ofetch.mock.calls[0];

    expect(url).toBe('/api/uploads/characters');
    expect(options.method).toBe('POST');
    expect(options.body).toBeInstanceOf(FormData);
    expect((options.body as FormData).get('file')).toBeInstanceOf(File);
  });
});
