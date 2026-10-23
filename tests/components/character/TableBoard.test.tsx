import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { TableBoard } from '@/resources/character/components/TableBoard';
import { renderWithProviders } from '../../support/render';

const zones = [
  { id: 10, table_id: 1, position: 0 },
  { id: 20, table_id: 1, position: 1 },
];

const characters = [
  { id: 1, zone_id: 10, name: 'Aldric' },
  { id: 2, zone_id: 10, name: 'Bram' },
];

function renderCard(character: { name: string }) {
  return (
    <button type="button">
      {character.name}
    </button>
  );
}

function pointer(type: string, x: number, y: number) {
  act(() => {
    window.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y }));
  });
}

function shellOf(characterId: number) {
  return document.querySelector<HTMLElement>(`[data-character-id="${characterId}"]`)!;
}

let dropTarget: Element | null = null;

beforeEach(() => {
  dropTarget = null;
  document.elementFromPoint = vi.fn(() => dropTarget);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('TableBoard — layout', () => {
  it('desenha uma coluna por divisão com as fichas dela e o texto de vazia', () => {
    renderWithProviders(
      <TableBoard
        zones={zones}
        characters={characters}
        renderCard={(c) => c.name}
        emptyZoneText="Nenhuma ficha aqui"
        renderZoneExtra={(zone, index) => `extra-${zone.id}-${index}`}
        trailing={<span>
          Nova divisão
        </span>}
        className="custom"
      />,
    );

    const columns = document.querySelectorAll('[data-zone-id]');

    expect(Array.from(columns).map((c) => c.getAttribute('data-zone-id'))).toEqual(['10', '20']);
    expect(columns[0].querySelectorAll('[data-character-id]')).toHaveLength(2);
    expect(columns[1]).toHaveTextContent('Nenhuma ficha aqui');
    expect(screen.getByText('extra-20-1')).toBeInTheDocument();
    expect(screen.getByText('Nova divisão')).toBeInTheDocument();
    expect(columns[0].parentElement).toHaveClass('custom');
  });

  it('sem onDropCharacter é só leitura: sem alça de mover e cursor padrão', () => {
    renderWithProviders(
      <TableBoard
        zones={zones}
        characters={characters}
        renderCard={(c) => c.name}
      />,
    );

    expect(screen.queryByTitle('Mover')).not.toBeInTheDocument();
    expect(shellOf(1)).toHaveClass('cursor-default');
    expect(document.querySelectorAll('[data-zone-id]')[1].querySelector('[data-character-id]')).toBeNull();

    fireEvent.pointerDown(shellOf(1), { clientX: 0, clientY: 0 });
    pointer('pointermove', 100, 100);

    expect(shellOf(1)).not.toHaveClass('opacity-35');
  });
});

describe('TableBoard — arrastar e soltar', () => {
  function setup() {
    const onDropCharacter = vi.fn();

    renderWithProviders(
      <TableBoard
        zones={zones}
        characters={characters}
        renderCard={renderCard}
        onDropCharacter={onDropCharacter}
      />,
    );

    return { onDropCharacter };
  }

  it('pela alça: arrasta com prévia seguindo o ponteiro e solta na divisão de destino', () => {
    const { onDropCharacter } = setup();

    fireEvent.pointerDown(screen.getAllByTitle('Mover')[0], { clientX: 5, clientY: 5 });

    expect(shellOf(1)).toHaveClass('opacity-35');

    pointer('pointermove', 300, 120);

    const preview = document.querySelector<HTMLElement>('.fixed.z-1000')!;

    expect(preview.style.left).toBe('300px');
    expect(preview.style.top).toBe('120px');

    dropTarget = document.querySelector('[data-zone-id="20"]');
    pointer('pointerup', 300, 120);

    expect(onDropCharacter).toHaveBeenCalledWith(1, 20);
    expect(document.querySelector('.fixed.z-1000')).toBeNull();
    expect(shellOf(1)).not.toHaveClass('opacity-35');
  });

  it('depois de arrastar, engole o clique sintético seguinte (não vira a carta)', () => {
    setup();

    const onClick = vi.fn();

    window.addEventListener('click', onClick);

    fireEvent.pointerDown(screen.getAllByTitle('Mover')[0], { clientX: 5, clientY: 5 });
    pointer('pointermove', 50, 50);
    dropTarget = document.querySelector('[data-zone-id="20"]');
    pointer('pointerup', 50, 50);

    act(() => {
      window.dispatchEvent(new MouseEvent('click'));
    });

    expect(onClick).not.toHaveBeenCalled();

    window.removeEventListener('click', onClick);
  });

  it('soltar fora de qualquer divisão ou cancelar o ponteiro mantém a ficha no lugar', () => {
    const { onDropCharacter } = setup();

    fireEvent.pointerDown(screen.getAllByTitle('Mover')[0], { clientX: 0, clientY: 0 });
    pointer('pointerup', 999, 999);

    fireEvent.pointerDown(screen.getAllByTitle('Mover')[0], { clientX: 0, clientY: 0 });
    dropTarget = document.querySelector('[data-zone-id="20"]');
    pointer('pointercancel', 0, 0);

    expect(onDropCharacter).not.toHaveBeenCalled();
    expect(document.querySelector('.fixed.z-1000')).toBeNull();
  });

  it('pelo corpo da carta: segurar 130ms inicia o arrasto', () => {
    vi.useFakeTimers();

    const { onDropCharacter } = setup();

    fireEvent.pointerDown(shellOf(2), { clientX: 10, clientY: 10 });

    expect(shellOf(2)).not.toHaveClass('opacity-35');

    act(() => vi.advanceTimersByTime(130));

    expect(shellOf(2)).toHaveClass('opacity-35');

    dropTarget = document.querySelector('[data-zone-id="10"]');
    pointer('pointerup', 10, 10);

    expect(onDropCharacter).toHaveBeenCalledWith(2, 10);
  });

  it('pelo corpo da carta: mover mais de 6px inicia na hora; menos que isso não', () => {
    const { onDropCharacter } = setup();

    fireEvent.pointerDown(shellOf(1), { clientX: 10, clientY: 10 });
    pointer('pointermove', 14, 14);

    expect(shellOf(1)).not.toHaveClass('opacity-35');

    pointer('pointermove', 30, 10);

    expect(shellOf(1)).toHaveClass('opacity-35');

    dropTarget = document.querySelector('[data-zone-id="20"]');
    pointer('pointerup', 30, 10);

    expect(onDropCharacter).toHaveBeenCalledWith(1, 20);
  });

  it('clique rápido no corpo (soltar antes de 130ms) não arrasta', () => {
    vi.useFakeTimers();

    const { onDropCharacter } = setup();

    fireEvent.pointerDown(shellOf(1), { clientX: 10, clientY: 10 });
    pointer('pointerup', 10, 10);
    act(() => vi.advanceTimersByTime(500));

    expect(shellOf(1)).not.toHaveClass('opacity-35');
    expect(onDropCharacter).not.toHaveBeenCalled();
  });

  it('apertar em botões/inputs dentro da carta não inicia arrasto', () => {
    vi.useFakeTimers();

    setup();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Aldric' }), { clientX: 0, clientY: 0 });
    act(() => vi.advanceTimersByTime(500));

    expect(shellOf(1)).not.toHaveClass('opacity-35');
  });
});
