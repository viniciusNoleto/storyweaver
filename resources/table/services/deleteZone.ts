import { appClient } from '@/utils/app-client';

export function deleteZoneService({ code, zoneId }: { code: string; zoneId: number }) {
  return appClient.delete<null>(`/api/tables/${code}/zones/${zoneId}`, { body: {} });
}
