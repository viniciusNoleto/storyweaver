import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { useTableStream } from '@/resources/table/hooks/useTableStream';
import { apiOk, createTestQueryClient } from '../../support/render';

const getTableService = vi.hoisted(() => vi.fn());

vi.mock('@/resources/table/services/getTable', () => ({
  getTableService,
  GET_TABLE_KEY: (code: string, forceDisplay = false) => ['get-table', code, forceDisplay ? 'display' : 'auto'],
}));

class FakeEventSource {
  static instances: FakeEventSource[] = [];

  listeners = new Map<string, (event: MessageEvent) => void>();

  closed = false;

  constructor(public url: string) {
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: (event: MessageEvent) => void) {
    this.listeners.set(type, listener);
  }

  removeEventListener(type: string) {
    this.listeners.delete(type);
  }

  close() {
    this.closed = true;
  }

  emit(data: string) {
    act(() => {
      this.listeners.get('state-changed')?.({ data } as MessageEvent);
    });
  }
}

const SNAPSHOT = { table: { code: 'ABC' }, you: { is_master: true }, zones: [], characters: [] };

beforeEach(() => {
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
  getTableService.mockReset().mockResolvedValue(apiOk(SNAPSHOT));
});

function renderStream(code: string, options?: Parameters<typeof useTableStream>[1]) {
  const queryClient = createTestQueryClient();

  return renderHook(({ c, o }) => useTableStream(c, o), {
    initialProps: { c: code, o: options },
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    ),
  });
}

describe('useTableStream', () => {
  it('busca o snapshot do Mestre e abre o SSE da mesa', async () => {
    const { result } = renderStream('ABC');

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.data).toEqual(SNAPSHOT));
    expect(getTableService).toHaveBeenCalledWith(expect.objectContaining({ code: 'ABC', forceDisplay: false }));
    expect(FakeEventSource.instances[0].url).toBe('/api/tables/ABC/stream');
    expect(result.current.isError).toBe(false);
  });

  it('forceDisplay pede a visão da Exibição', async () => {
    renderStream('ABC', { forceDisplay: true });

    await waitFor(() => expect(getTableService).toHaveBeenCalledWith(expect.objectContaining({ forceDisplay: true })));
  });

  it('cada evento refaz o fetch; character-action também chama o callback mais recente', async () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = renderStream('ABC', { onCharacterAction: first });

    await waitFor(() => expect(getTableService).toHaveBeenCalledTimes(1));

    rerender({ c: 'ABC', o: { onCharacterAction: latest } });

    const source = FakeEventSource.instances[0];
    const action = { character_id: 4, action: 'damage', source_character_id: null };

    source.emit(JSON.stringify({ type: 'state-changed' }));
    source.emit(JSON.stringify({ type: 'character-action', data: action }));
    source.emit('isso não é JSON');

    await waitFor(() => expect(getTableService).toHaveBeenCalledTimes(4));
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
    expect(latest).toHaveBeenCalledWith(action);
    expect(FakeEventSource.instances).toHaveLength(1);
  });

  it('sem callback, character-action só refaz o fetch', async () => {
    renderStream('ABC');

    await waitFor(() => expect(getTableService).toHaveBeenCalledTimes(1));

    FakeEventSource.instances[0].emit(JSON.stringify({ type: 'character-action', data: {} }));

    await waitFor(() => expect(getTableService).toHaveBeenCalledTimes(2));
  });

  it('fecha a conexão ao desmontar e reabre ao trocar de mesa', async () => {
    const { rerender, unmount } = renderStream('ABC');

    rerender({ c: 'XYZ', o: undefined });

    expect(FakeEventSource.instances[0].closed).toBe(true);
    expect(FakeEventSource.instances[1].url).toBe('/api/tables/XYZ/stream');

    unmount();

    expect(FakeEventSource.instances[1].closed).toBe(true);
  });

  it('sem código não busca nem conecta', () => {
    renderStream('');

    expect(getTableService).not.toHaveBeenCalled();
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it('expõe o erro da query', async () => {
    getTableService.mockRejectedValue(new Error('404'));

    const { result } = renderStream('NOPE');

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe('404');
    expect(result.current.data).toBeUndefined();
  });

  it('refetch manual está exposto', async () => {
    const { result } = renderStream('ABC');

    await waitFor(() => expect(result.current.data).toBeDefined());
    await act(async () => {
      await result.current.refetch();
    });

    expect(getTableService).toHaveBeenCalledTimes(2);
  });
});
