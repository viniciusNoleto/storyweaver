import { appClient } from '@/utils/app-client';
import type { ITableZone } from '../models/TableZone';

export function createZoneService({ code }: { code: string }) {
  return appClient.post<ITableZone>(`/api/tables/${code}/zones`, { body: {} });
}
