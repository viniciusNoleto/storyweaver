import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { TargetingCursor, TARGETING_VISUAL, type ITargetingState } from '@/resources/character/components/TargetingCursor';
import { renderWithProviders } from '../../support/render';

function Board({ targeting, onPick, onCancel }: { targeting: ITargetingState | null; onPick: (id: number) => void; onCancel: () => void }) {
  return (
    <>
      <div data-character-id="1">
        <span>
          Origem
        </span>
      </div>

      <div data-character-id="2">
        <span>
          Alvo
        </span>
      </div>

      <p>
        Fora
      </p>

      <TargetingCursor
        targeting={targeting}
        onPick={onPick}
        onCancel={onCancel}
      />
    </>
  );
}

const TARGETING: ITargetingState = { kind: 'dano', sourceId: 1, initialPointer: { x: 40, y: 60 } };

function setup(targeting: ITargetingState | null = TARGETING) {
  const onPick = vi.fn();
  const onCancel = vi.fn();
  const view = renderWithProviders(
    <Board
      targeting={targeting}
      onPick={onPick}
      onCancel={onCancel}
    />,
  );

  return { ...view, onPick, onCancel };
}

describe('TargetingCursor', () => {
  it('inativo não desenha nada', () => {
    const { container } = setup(null);

    expect(container.querySelector('svg')).toBeNull();
  });

  it('desenha a linha da origem até o ponteiro e o ícone segue o mouse', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 100, height: 200 } as DOMRect);

    const { container } = setup();
    const line = container.querySelector('line')!;
    const cursor = container.querySelector<HTMLElement>('.animate-targeting-spin')!;

    expect(line.getAttribute('x1')).toBe('50');
    expect(line.getAttribute('y1')).toBe('100');
    expect(line.getAttribute('stroke')).toBe(TARGETING_VISUAL.dano.color);
    expect(cursor.style.left).toBe('40px');
    expect(cursor.querySelector('[data-icon="mingcute:sword-line"]')).not.toBeNull();

    act(() => {
      window.dispatchEvent(new MouseEvent('pointermove', { clientX: 300, clientY: 400 }));
    });

    expect(cursor.style.left).toBe('300px');
    expect(cursor.style.top).toBe('400px');
    expect(line.getAttribute('x2')).toBe('300');
    expect(line.getAttribute('y2')).toBe('400');

    vi.restoreAllMocks();
  });

  it('clicar em outra carta escolhe o alvo e impede o clique normal', () => {
    const { onPick, onCancel } = setup();
    const target = screen.getByText('Alvo');
    const bubbled = vi.fn();

    target.addEventListener('click', bubbled);
    fireEvent.click(target);

    expect(onPick).toHaveBeenCalledWith(2);
    expect(onCancel).not.toHaveBeenCalled();
    expect(bubbled).not.toHaveBeenCalled();
  });

  it('clicar na própria carta de origem ou com o botão direito cancela', () => {
    const { onPick, onCancel } = setup();

    fireEvent.click(screen.getByText('Origem'));
    fireEvent.contextMenu(window);

    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('clicar fora de qualquer carta mantém a mira ativa', () => {
    const { onPick, onCancel } = setup();

    fireEvent.click(screen.getByText('Fora'));

    expect(onPick).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('sem a carta de origem no DOM ainda funciona, e desliga os ouvintes ao desmontar', () => {
    const onPick = vi.fn();
    const { unmount } = renderWithProviders(
      <TargetingCursor
        targeting={{ kind: 'cura', sourceId: 99, initialPointer: { x: 1, y: 2 } }}
        onPick={onPick}
        onCancel={vi.fn()}
      />,
    );

    expect(document.querySelector('line')!.getAttribute('stroke')).toBe(TARGETING_VISUAL.cura.color);

    unmount();

    expect(() => window.dispatchEvent(new MouseEvent('pointermove', { clientX: 1, clientY: 1 }))).not.toThrow();
  });
});
