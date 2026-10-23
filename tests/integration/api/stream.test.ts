import { afterEach, describe, expect, it, vi } from 'vitest';
import { publish } from '@/libs/realtime';
import { GET as stream } from '@/app/api/tables/[code]/stream/route';
import { routeParams } from '../../support/api';

async function openStream(code: string) {
  const controller = new AbortController();
  const request = new Request(`http://localhost/api/tables/${code}/stream`, { signal: controller.signal });
  const response = await stream(request, routeParams({ code }));
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();

  return {
    response,
    controller,
    async next() {
      const { value } = await reader.read();

      return decoder.decode(value);
    },
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('GET /api/tables/[code]/stream', () => {
  it('abre um stream SSE e repassa os eventos do canal da mesa (código normalizado)', async () => {
    const sse = await openStream('abc123');

    expect(sse.response.headers.get('Content-Type')).toBe('text/event-stream');
    expect(sse.response.headers.get('Cache-Control')).toBe('no-cache, no-transform');
    expect(await sse.next()).toBe(': connected\n\n');

    publish('table:ABC123');

    expect(await sse.next()).toBe('event: state-changed\ndata: {"type":"state-changed"}\n\n');

    publish('table:ABC123', { type: 'character-action', data: { character_id: 1, action: 'heal', source_character_id: null } });

    expect(await sse.next()).toBe('event: state-changed\ndata: {"type":"character-action","data":{"character_id":1,"action":"heal","source_character_id":null}}\n\n');

    sse.controller.abort();
  });

  it('envia heartbeat a cada 25s e para de ouvir o canal ao abortar', async () => {
    vi.useFakeTimers();

    const sse = await openStream('HB0001');

    await sse.next();
    vi.advanceTimersByTime(25000);

    expect(await sse.next()).toBe(': heartbeat\n\n');

    sse.controller.abort();

    // Depois do abort o listener foi removido: publicar não pode quebrar nem enfileirar nada.
    expect(() => publish('table:HB0001')).not.toThrow();
    expect(() => vi.advanceTimersByTime(25000)).not.toThrow();
  });
});
