'use client';

import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTableService, GET_TABLE_KEY, GetTableServiceResponse } from '../services/getTable';

export type UseTableStreamCharacterAction = {
  character_id: number;
  action: 'damage' | 'heal' | 'mana-spend' | 'mana-restore' | 'extra-add' | 'extra-remove' | 'estado';
  source_character_id?: number | null;
};

export function useTableStream(code: string, options?: { forceDisplay?: boolean; onCharacterAction?: (data: UseTableStreamCharacterAction) => void }) {
  const forceDisplay = options?.forceDisplay ?? false;

  const query = useQuery({
    queryKey: GET_TABLE_KEY(code, forceDisplay),
    queryFn: ({ signal }) => getTableService({ signal, code, forceDisplay }),
    enabled: !!code,
  });

  const refetchRef = useRef(query.refetch);
  const onCharacterActionRef = useRef(options?.onCharacterAction);

  useEffect(() => {
    refetchRef.current = query.refetch;
  });

  useEffect(() => {
    onCharacterActionRef.current = options?.onCharacterAction;
  });

  useEffect(() => {
    if (!code) return;

    const source = new EventSource(`/api/tables/${code}/stream`);

    const handleStateChanged = (event: MessageEvent) => {
      let parsed: { type: string; data?: unknown } = { type: 'state-changed' };

      try {
        parsed = JSON.parse(event.data);
      } catch {
        parsed = { type: 'state-changed' };
      }

      refetchRef.current();

      if (parsed.type === 'character-action') {
        onCharacterActionRef.current?.(parsed.data as UseTableStreamCharacterAction);
      }
    };

    source.addEventListener('state-changed', handleStateChanged);

    return () => {
      source.removeEventListener('state-changed', handleStateChanged);
      source.close();
    };
  }, [code]);

  return {
    data: query.data?.data as GetTableServiceResponse | undefined,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
