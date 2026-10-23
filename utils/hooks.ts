import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";
import { useDebouncedCallback } from '@mantine/hooks';

export function useDebouncedEffect(
  effect: () => void,
  deps: DependencyList,
  delay: number
) {
  const debouncedEffect = useDebouncedCallback(effect, delay)

  useNotFirstEffect(() => {
    debouncedEffect()
  }, deps)
}

export function useNotFirstEffect(effect: () => void, deps: DependencyList) {
  const [rendered, setRendered] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line
    if (!rendered) setRendered(true)
    else effect()
  }, deps);
}

export function useStoppableEffect(
  effect: () => void,
  deps: unknown[]
) {
  const stopped = useRef(false);

  const stop = () => (stopped.current = true)

  useEffect(() => {
    if (stopped.current) return

    effect();
  }, deps);

  return stop;
}

// Fila serial: cada tarefa só começa depois que a anterior terminar (com sucesso ou erro).
// Útil quando a próxima requisição depende do resultado da anterior.
export function useSerialQueue() {
  const tailRef = useRef<Promise<unknown>>(Promise.resolve());

  return useCallback(<T>(task: () => Promise<T>): Promise<T> => {
    const run = tailRef.current.then(task, task);

    tailRef.current = run.catch(() => {});

    return run;
  }, []);
}
