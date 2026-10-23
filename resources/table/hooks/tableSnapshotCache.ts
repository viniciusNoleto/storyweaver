import type { QueryClient } from '@tanstack/react-query';
import type { AppApiResponse } from '@/utils/app-client';
import type { ICharacterMaster } from '@/resources/character/models/Character';
import { GET_TABLE_KEY, type GetTableServiceResponse } from '../services/getTable';

type TableSnapshot = AppApiResponse<GetTableServiceResponse>;

// Lê o personagem do snapshot do Mestre (o mesmo cache que `useTableStream` alimenta).
export function getCachedMasterCharacter(queryClient: QueryClient, code: string, characterId: number) {
  const snapshot = queryClient.getQueryData<TableSnapshot>(GET_TABLE_KEY(code));

  return (snapshot?.data.characters as ICharacterMaster[] | undefined)?.find((c) => c.id === characterId);
}

// Aplica no cache, na hora, o personagem devolvido por uma mutação — sem esperar o refetch.
// Assim uma ação seguinte já parte do valor atualizado.
export function setCachedMasterCharacter(queryClient: QueryClient, code: string, character: ICharacterMaster) {
  queryClient.setQueryData<TableSnapshot>(GET_TABLE_KEY(code), (snapshot) => {
    if (!snapshot) return snapshot;

    return {
      ...snapshot,
      data: {
        ...snapshot.data,
        characters: (snapshot.data.characters as ICharacterMaster[]).map((c) => (c.id === character.id ? character : c)),
      },
    };
  });
}
