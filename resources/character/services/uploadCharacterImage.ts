import { appClient } from '@/utils/app-client';

export type UploadCharacterImageServiceResponse = {
  url: string;
};

export function uploadCharacterImageService({ file }: { file: File }) {
  const formData = new FormData();

  formData.append('file', file);

  return appClient.post<UploadCharacterImageServiceResponse>('/api/uploads/characters', { body: formData });
}
