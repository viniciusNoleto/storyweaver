import { appClient } from '@/utils/app-client';
import { PayloadBody } from '@/shared/types/api';

export type CreateTableServicePayload = {
  name?: string;
};

export type CreateTableServiceResponse = {
  code: string;
  master_key: string;
};

export function createTableService({ body }: PayloadBody<CreateTableServicePayload>) {
  return appClient.post<CreateTableServiceResponse>('/api/tables', { body });
}
