import { appClient } from '@/utils/app-client';

export function deleteTableService({ code }: { code: string }) {
  return appClient.delete<null>(`/api/tables/${code}`, { body: {} });
}
