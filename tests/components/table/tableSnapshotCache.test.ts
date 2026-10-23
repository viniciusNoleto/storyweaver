import { describe, expect, it } from 'vitest';
import { getCachedMasterCharacter, setCachedMasterCharacter } from '@/resources/table/hooks/tableSnapshotCache';
import { apiOk, createTestQueryClient, masterCharacter } from '../../support/render';

const KEY = ['get-table', 'ABC', 'auto'];

function seed() {
  const queryClient = createTestQueryClient();
  const snapshot = apiOk({ table: { code: 'ABC' }, you: { is_master: true }, zones: [], characters: [masterCharacter({ id: 1, mana_current: 2 }), masterCharacter({ id: 2 })] });

  queryClient.setQueryData(KEY, snapshot);

  return { queryClient, snapshot };
}

describe('tableSnapshotCache', () => {
  it('lê um personagem do snapshot do Mestre', () => {
    const { queryClient } = seed();

    expect(getCachedMasterCharacter(queryClient, 'ABC', 1)?.mana_current).toBe(2);
    expect(getCachedMasterCharacter(queryClient, 'ABC', 99)).toBeUndefined();
    expect(getCachedMasterCharacter(queryClient, 'OUTRA', 1)).toBeUndefined();
  });

  it('substitui só o personagem atualizado, sem mutar o snapshot anterior', () => {
    const { queryClient, snapshot } = seed();

    setCachedMasterCharacter(queryClient, 'ABC', masterCharacter({ id: 1, mana_current: 0 }));

    expect(getCachedMasterCharacter(queryClient, 'ABC', 1)?.mana_current).toBe(0);
    expect(getCachedMasterCharacter(queryClient, 'ABC', 2)).toBe(snapshot.data.characters[1]);
    expect(snapshot.data.characters[0].mana_current).toBe(2);
    expect(queryClient.getQueryData<typeof snapshot>(KEY)?.data.table).toBe(snapshot.data.table);
  });

  it('não cria snapshot se ainda não há nada no cache', () => {
    const queryClient = createTestQueryClient();

    setCachedMasterCharacter(queryClient, 'ABC', masterCharacter());

    expect(queryClient.getQueryData(KEY)).toBeUndefined();
  });
});
