import type { ETableStatus } from '../enums/TableStatus';

export interface ITable {
  id: number;
  code: string;
  name: string | null;
  status: `${ETableStatus}`;
  created_at: string | null;
}

export interface ITableRecord extends ITable {
  master_key_hash: string;
}
