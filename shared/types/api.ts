import { SupportedLocale } from '@/shared/constants/locale';

export type ApiMessage = Record<SupportedLocale, string>;

export type PayloadBody<T extends FormData | object> = {
  body: T;
};

export type PayloadQuery<T extends object> = {
  query?: T;
};
