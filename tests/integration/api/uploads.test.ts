import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { POST as uploadImage } from '@/app/api/uploads/characters/route';
import { readJson } from '../../support/api';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'characters');
const written: string[] = [];

function uploadRequest(file?: File | string) {
  const form = new FormData();

  if (file !== undefined) form.append('file', file);

  return new Request('http://localhost/api/uploads/characters', { method: 'POST', body: form });
}

afterEach(async () => {
  await Promise.all(written.splice(0).map((file) => rm(file, { force: true })));
});

describe('POST /api/uploads/characters', () => {
  it.each([
    ['image/png', 'png'],
    ['image/jpeg', 'jpg'],
    ['image/webp', 'webp'],
    ['image/gif', 'gif'],
  ])('salva %s em public/uploads/characters com extensão .%s', async (type, extension) => {
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const { status, body } = await readJson(await uploadImage(uploadRequest(new File([bytes], 'retrato', { type }))));

    expect(status).toBe(201);
    expect(body.message['pt-br']).toBe('Imagem enviada com sucesso.');
    expect(body.data.url).toMatch(new RegExp(`^/uploads/characters/[0-9a-f-]{36}\\.${extension}$`));

    const filePath = path.join(UPLOAD_DIR, path.basename(body.data.url));

    written.push(filePath);

    expect(new Uint8Array(await readFile(filePath))).toEqual(bytes);
  });

  it('retorna 422 sem arquivo, com campo texto ou sem multipart', async () => {
    const notMultipart = new Request('http://localhost/', { method: 'POST', body: 'x' });

    for (const request of [uploadRequest(), uploadRequest('texto'), notMultipart]) {
      const { status, body } = await readJson(await uploadImage(request));

      expect(status).toBe(422);
      expect(body.message['pt-br']).toBe('Nenhum arquivo enviado.');
    }
  });

  it('retorna 422 para formato não suportado', async () => {
    const { status, body } = await readJson(await uploadImage(uploadRequest(new File(['x'], 'a.svg', { type: 'image/svg+xml' }))));

    expect(status).toBe(422);
    expect(body.message['pt-br']).toContain('Formato de imagem não suportado');
  });

  it('retorna 422 para arquivo acima de 5MB', async () => {
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
    const { status, body } = await readJson(await uploadImage(uploadRequest(big)));

    expect(status).toBe(422);
    expect(body.message['pt-br']).toBe('Imagem muito grande (máximo 5MB).');
  });

  it('retorna 500 quando a gravação falha', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const file = new File(['x'], 'a.png', { type: 'image/png' });

    vi.spyOn(file, 'arrayBuffer').mockRejectedValueOnce(new Error('disco cheio'));

    const request = uploadRequest(file);

    vi.spyOn(request, 'formData').mockResolvedValueOnce({ get: () => file } as unknown as FormData);

    expect((await uploadImage(request)).status).toBe(500);
  });
});
