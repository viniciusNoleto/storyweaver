import { appClient } from '@/utils/app-client';
import { PayloadBody } from '@/shared/types/api';
import type { ITable } from '../models/Table';

export type AuthenticateMasterServicePayload = {
  key: string;
};

export type AuthenticateMasterServiceResponse = {
  table: ITable;
};

export function authenticateMasterService({ code, body }: PayloadBody<AuthenticateMasterServicePayload> & { code: string }) {
  return appClient.post<AuthenticateMasterServiceResponse>(`/api/tables/${code}/master`, { body });
}
