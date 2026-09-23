import { appClient } from '@/utils/app-client';
import { QueryFnCtx } from '@/shared/types/tanstack';
import type { ICharacterDisplay, ICharacterMaster } from '@/resources/character/models/Character';
import type { ITable } from '../models/Table';
import type { ITableZone } from '../models/TableZone';

export type GetTableServiceResponse = {
  table: ITable;
  you: { is_master: boolean };
  zones: ITableZone[];
  characters: ICharacterMaster[] | ICharacterDisplay[];
};

export const GET_TABLE_KEY = (code: string, forceDisplay = false) => [
  'get-table',
  code,
  forceDisplay ? 'display' : 'auto',
];

export function getTableService({
  signal,
  code,
  forceDisplay = false,
}: QueryFnCtx & { code: string; forceDisplay?: boolean }) {
  const query = forceDisplay ? '?view=display' : '';

  return appClient.get<GetTableServiceResponse>(`/api/tables/${code}${query}`, { signal });
}
