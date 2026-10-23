import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import * as yup from 'yup';
import { useDebouncedEffect, useNotFirstEffect, useSerialQueue, useStoppableEffect } from '@/utils/hooks';
import { setStateByProduce, setStateDeepValue, useBooleanRecordState, useImmediateState, useRecordState, useTrimmedStringState, useValidatedFormState } from '@/utils/state';
import { useState } from 'react';

describe('useTrimmedStringState', () => {
  it('guarda o valor sem espaços nas pontas; vazio vira ""', () => {
    const { result } = renderHook(() => useTrimmedStringState('a'));

    act(() => result.current[1]('  b  '));

    expect(result.current[0]).toBe('b');

    act(() => result.current[1](''));

    expect(result.current[0]).toBe('');
  });
});

describe('useImmediateState', () => {
  it('aplica o novo valor de forma síncrona', () => {
    const { result } = renderHook(() => useImmediateState(1));

    act(() => result.current[1](5));

    expect(result.current[0]).toBe(5);
  });
});

describe('useRecordState / useBooleanRecordState', () => {
  it('field(path) expõe value/onChange para caminhos aninhados', () => {
    const { result } = renderHook(() => useRecordState({ filters: { search: '' }, page: 1 }));

    expect(result.current.field('filters.search').value).toBe('');

    act(() => result.current.field('filters.search').onChange('dragão'));
    act(() => result.current.setValue('page', 3));

    expect(result.current.state).toEqual({ filters: { search: 'dragão' }, page: 3 });
  });

  it('useBooleanRecordState funciona como um record de flags', () => {
    const { result } = renderHook(() => useBooleanRecordState<'a' | 'b'>({ a: false, b: undefined }));

    act(() => result.current.setValue('b', true));

    expect(result.current.state).toEqual({ a: false, b: true });
  });
});

describe('useValidatedFormState', () => {
  const schema = yup.object({
    name: yup.string().default('').required('Nome obrigatório'),
    age: yup.number().default(0).min(18, 'Maior de idade'),
  });

  it('começa com o default do schema', () => {
    const { result } = renderHook(() => useValidatedFormState(schema));

    expect(result.current.state).toEqual({ name: '', age: 0 });
    expect(result.current.field('name')).toMatchObject({ value: '', error: undefined });
  });

  it('validate() preenche todos os erros e devolve false; depois true quando válido', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = renderHook(() => useValidatedFormState(schema));

    let valid = true;

    await act(async () => {
      valid = await result.current.validate();
    });

    expect(valid).toBe(false);
    expect(result.current.errors).toEqual({ name: 'Nome obrigatório', age: 'Maior de idade' });
    expect(result.current.field('name').error).toBe('Nome obrigatório');

    act(() => {
      result.current.field('name').onChange('Ana');
      result.current.setValue('age', 30);
    });

    await act(async () => {
      valid = await result.current.validate();
    });

    expect(valid).toBe(true);

    consoleError.mockRestore();
  });

  it('onValidate valida só o campo e limpa o erro quando passa', async () => {
    const { result } = renderHook(() => useValidatedFormState(schema));

    await act(async () => {
      result.current.field('name').onValidate();
      await Promise.resolve();
    });

    expect(result.current.errors.name).toBe('Nome obrigatório');

    act(() => result.current.field('name').onChange('Ana'));

    await act(async () => {
      result.current.field('name').onValidate();
      await Promise.resolve();
    });

    expect(result.current.errors.name).toBeUndefined();
  });

  it('erro não-string no caminho não aparece no field; setErrorValue define erro manual', () => {
    const { result } = renderHook(() => useValidatedFormState(schema));

    act(() => result.current.setErrors({ name: { nested: 'x' } }));

    expect(result.current.field('name').error).toBeUndefined();

    act(() => result.current.setErrorValue('age', 'Manual'));

    expect(result.current.field('age').error).toBe('Manual');
  });
});

describe('setStateByProduce / setStateDeepValue', () => {
  it('atualizam o estado de forma imutável', () => {
    const { result } = renderHook(() => useState({ list: [1], deep: { v: 'a' } }));
    const before = result.current[0];

    act(() => setStateByProduce(result.current[1], (draft) => {
      draft.list.push(2);
    }));
    act(() => setStateDeepValue(result.current[1], 'deep.v', 'b'));

    expect(result.current[0]).toEqual({ list: [1, 2], deep: { v: 'b' } });
    expect(before).toEqual({ list: [1], deep: { v: 'a' } });
  });
});

describe('hooks de efeito', () => {
  it('useNotFirstEffect ignora a montagem e roda nas mudanças seguintes', () => {
    const effect = vi.fn();
    const { rerender } = renderHook(({ dep }) => useNotFirstEffect(effect, [dep]), { initialProps: { dep: 1 } });

    expect(effect).not.toHaveBeenCalled();

    rerender({ dep: 2 });
    rerender({ dep: 3 });

    expect(effect).toHaveBeenCalledTimes(2);
  });

  it('useDebouncedEffect agrupa mudanças rápidas numa única execução', () => {
    vi.useFakeTimers();

    const effect = vi.fn();
    const { rerender } = renderHook(({ dep }) => useDebouncedEffect(effect, [dep], 500), { initialProps: { dep: 'a' } });

    rerender({ dep: 'ab' });
    rerender({ dep: 'abc' });

    act(() => vi.advanceTimersByTime(499));

    expect(effect).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));

    expect(effect).toHaveBeenCalledTimes(1);
  });

  it('useStoppableEffect roda até stop() ser chamado', () => {
    const effect = vi.fn();
    const { result, rerender } = renderHook(({ dep }) => useStoppableEffect(effect, [dep]), { initialProps: { dep: 1 } });

    expect(effect).toHaveBeenCalledTimes(1);

    rerender({ dep: 2 });

    expect(effect).toHaveBeenCalledTimes(2);

    result.current();
    rerender({ dep: 3 });

    expect(effect).toHaveBeenCalledTimes(2);
  });
});

describe('useSerialQueue', () => {
  function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });

    return { promise, resolve, reject };
  }

  it('só começa a próxima tarefa quando a anterior termina, e devolve o resultado de cada uma', async () => {
    const { result } = renderHook(() => useSerialQueue());
    const first = deferred<string>();
    const order: string[] = [];

    const a = result.current(() => {
      order.push('a:start');

      return first.promise;
    });
    const b = result.current(async () => {
      order.push('b:start');

      return 'b';
    });

    await Promise.resolve();

    expect(order).toEqual(['a:start']);

    first.resolve('a');

    await expect(a).resolves.toBe('a');
    await expect(b).resolves.toBe('b');
    expect(order).toEqual(['a:start', 'b:start']);
  });

  it('uma tarefa que falha rejeita só a si mesma e não trava a fila', async () => {
    const { result } = renderHook(() => useSerialQueue());

    const failing = result.current(() => Promise.reject(new Error('falhou')));
    const next = result.current(async () => 'ok');

    await expect(failing).rejects.toThrow('falhou');
    await expect(next).resolves.toBe('ok');
  });

  it('mantém a mesma função entre renders', () => {
    const { result, rerender } = renderHook(() => useSerialQueue());
    const before = result.current;

    rerender();

    expect(result.current).toBe(before);
  });
});
