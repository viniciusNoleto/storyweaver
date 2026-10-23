import { describe, expect, it, vi } from 'vitest';
import { fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CharacterCard, type CharacterCardProps } from '@/resources/character/components/CharacterCard';
import { EStatusEffect } from '@/resources/character/enums/StatusEffect';
import type { ICharacterMaster } from '@/resources/character/models/Character';
import { masterCharacter, renderWithProviders } from '../../support/render';

function setup(character: Partial<ICharacterMaster> = {}, fx: CharacterCardProps['fx'] = null) {
  const handlers = {
    onManaClick: vi.fn(),
    onStartDano: vi.fn(),
    onStartCura: vi.fn(),
    onStartVidaExtra: vi.fn(),
    onStartEstado: vi.fn(),
    onOpenDano: vi.fn(),
    onOpenCura: vi.fn(),
    onOpenVidaExtra: vi.fn(),
    onOpenMana: vi.fn(),
    onOpenEstado: vi.fn(),
    onOpenEdit: vi.fn(),
    onToggleVisible: vi.fn(),
    onRemove: vi.fn(),
  };
  const view = renderWithProviders(
    <CharacterCard
      character={masterCharacter(character)}
      fx={fx}
      {...handlers}
    />,
  );
  const [front, back] = Array.from(view.container.querySelectorAll<HTMLElement>('.backface-hidden'));

  return { ...view, handlers, front, back };
}

describe('CharacterCard — frente', () => {
  it('mostra nome e tipo; os 4 atalhos iniciam a mira sem virar a carta', async () => {
    const { front, handlers } = setup({ name: 'Aldric', type: 'NPC' });

    expect(within(front).getByText('Aldric')).toBeInTheDocument();
    expect(within(front).getByText('NPC')).toBeInTheDocument();

    await userEvent.click(within(front).getByTitle('Realizar ataque'));
    await userEvent.click(within(front).getByTitle('Realizar cura'));
    await userEvent.click(within(front).getByTitle('Aplicar vida extra em'));
    await userEvent.click(within(front).getByTitle('Aplicar efeito em'));

    expect(handlers.onStartDano).toHaveBeenCalledWith(expect.objectContaining({ type: 'click' }));
    expect(handlers.onStartCura).toHaveBeenCalledTimes(1);
    expect(handlers.onStartVidaExtra).toHaveBeenCalledTimes(1);
    expect(handlers.onStartEstado).toHaveBeenCalledTimes(1);
    expect(front).toHaveClass('pointer-events-auto');
  });

  it('a moldura usa a cor da vida (incluindo vida extra)', () => {
    const { front } = setup({ hp_current: 0, hp_max: 15, extra_hp: 5 });

    expect(front.style.borderColor).toBe('rgb(217, 127, 29)');
    expect(front.style.getPropertyValue('--hp-glow-a')).toBe('#d97f1d66');
  });

  it('perto da morte (≤ 20%) pulsa e mostra a caveira; morto fica cinza', () => {
    const near = setup({ hp_current: 2, hp_max: 10, image_url: '/a.png' });

    expect(near.front.className).toContain('dangerPulse');
    expect(near.front.querySelector('[data-icon="mingcute:skull-line"]')).not.toBeNull();

    near.unmount();

    const dead = setup({ hp_current: 0, hp_max: 10, image_url: '/a.png' });

    expect(dead.front.className).not.toContain('dangerPulse');
    expect(within(dead.front).getByRole('img').className).toContain('grayscale');
  });

  it('cristais de mana chamam onManaClick sem virar a carta', () => {
    const { front, handlers, container } = setup({ has_mana: true, mana_current: 1, mana_max: 3 });

    fireEvent.click(container.querySelectorAll('.group\\/crystal')[2]);

    expect(handlers.onManaClick).toHaveBeenCalledWith(3);
    expect(front).toHaveClass('pointer-events-auto');
  });

  it.each([
    ['mana-gain', 'drop-shadow-[0_0_8px_#7cc4ff]'],
    ['mana-loss', 'drop-shadow-[0_0_8px_#5a4a8a]'],
  ] as const)('efeito %s faz os cristais brilharem', (type, glow) => {
    const { container } = setup({ has_mana: true, mana_current: 1, mana_max: 3 }, { type, token: 1 });

    expect(container.querySelector('.group\\/crystal')!.parentElement).toHaveClass(glow);
  });

  it.each([
    ['cast-dano', 'mingcute:sword-line'],
    ['cast-cura', 'mingcute:heart-line'],
    ['cast-vida-extra', 'bx:shield-plus'],
    ['cast-estado', 'mingcute:sparkles-line'],
  ] as const)('efeito %s mostra o ícone de lançamento', (type, icon) => {
    const { front } = setup({}, { type, token: 1 });

    expect(front.querySelector('[class*="castFxFade"]')?.querySelector(`[data-icon="${icon}"]`)).not.toBeNull();
  });

  it('efeito de dano anima a frente', () => {
    const { front } = setup({}, { type: 'damage', token: 1 });

    expect(front.className).toContain('fxDamage');
  });

  it('mostra as condições ativas como emblemas', () => {
    const { front } = setup({ status_effects: [EStatusEffect.PRESO, EStatusEffect.SANGRANDO] });

    expect(within(front).getByTitle('Preso')).toBeInTheDocument();
    expect(within(front).getByTitle('Sangrando')).toBeInTheDocument();
  });
});

describe('CharacterCard — verso', () => {
  it('clicar na frente vira a carta; clicar no verso desvira', async () => {
    const { front, back } = setup();

    await userEvent.click(front);

    expect(front).toHaveClass('pointer-events-none');
    expect(back).toHaveClass('pointer-events-auto');

    await userEvent.click(back);

    expect(front).toHaveClass('pointer-events-auto');
  });

  it('mostra vida, vida extra e mana com barras proporcionais', () => {
    const { back } = setup({ hp_current: 6, hp_max: 10, extra_hp: 2, has_mana: true, mana_current: 1, mana_max: 4 });

    expect(within(back).getByText(/6\/10/)).toBeInTheDocument();
    expect(within(back).getByText('+2')).toBeInTheDocument();
    expect(within(back).getByText('1/4')).toBeInTheDocument();

    const bars = back.querySelectorAll<HTMLElement>('.h-full.rounded-\\[5px\\]');

    expect(bars[0].style.width).toBe(`${(8 / 12) * 100}%`);
    expect(bars[1].style.width).toBe('25%');
  });

  it('sem mana nem condições: esconde a barra de mana e o botão de mana', () => {
    const { back } = setup({ has_mana: false, mana_max: 0 });

    expect(within(back).queryByText('Mana')).not.toBeInTheDocument();
    expect(within(back).queryByTitle('Mana')).not.toBeInTheDocument();
    expect(within(back).getByText('Nenhuma condição ativa')).toBeInTheDocument();
    expect(within(back).queryByText('+0')).not.toBeInTheDocument();
  });

  it('lista as condições pelo nome', () => {
    const { back } = setup({ status_effects: [EStatusEffect.ENFEITICADO] });

    expect(within(back).getByText('Enfeitiçado')).toBeInTheDocument();
  });

  it('botões do verso abrem os modais certos sem desvirar a carta', async () => {
    const { front, back, handlers } = setup({ has_mana: true, mana_current: 1, mana_max: 2 });

    await userEvent.click(front);
    await userEvent.click(within(back).getByTitle('Realizar ataque'));
    await userEvent.click(within(back).getByTitle('Realizar cura'));
    await userEvent.click(within(back).getByTitle('Aplicar vida extra em'));
    await userEvent.click(within(back).getByTitle('Mana'));
    await userEvent.click(within(back).getByTitle('Aplicar efeito em'));
    await userEvent.click(within(back).getByTitle('Editar personagem'));
    await userEvent.click(within(back).getByRole('switch'));
    await userEvent.click(within(back).getByTitle('Remover'));

    expect(handlers.onOpenDano).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenCura).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenVidaExtra).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenMana).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenEstado).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenEdit).toHaveBeenCalledTimes(1);
    expect(handlers.onToggleVisible).toHaveBeenCalledTimes(1);
    expect(handlers.onRemove).toHaveBeenCalledTimes(1);
    expect(back).toHaveClass('pointer-events-auto');
  });

  it('o interruptor reflete a visibilidade', () => {
    const { back } = setup({ visible: false });

    expect(within(back).getByRole('switch')).not.toBeChecked();
  });
});
