import { appClient } from '@/utils/app-client';

export function deleteCharacterService({ code, characterId }: { code: string; characterId: number }) {
  return appClient.delete<null>(`/api/tables/${code}/characters/${characterId}`, { body: {} });
}
