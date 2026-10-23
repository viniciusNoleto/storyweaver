import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ActionModals, type ActionModalKind } from '@/resources/character/components/ActionModals';
import { EStatusEffect } from '@/resources/character/enums/StatusEffect';
import type { ICharacterMaster } from '@/resources/character/models/Character';
import { apiError, apiOk, createTestQueryClient, masterCharacter, renderWithProviders } from '../../support/render';

const applyCharacterActionService = vi.hoisted(() => vi.fn());
const updateCharacterService = vi.hoisted(() => vi.fn());

vi.mock('@/resources/character/services/applyCharacterAction', () => ({ applyCharacterActionService }));
vi.mock('@/resources/character/services/updateCharacter', () => ({ updateCharacterService }));

beforeEach(() => {
  applyCharacterActionService.mockReset().mockResolvedValue(apiOk(masterCharacter()));
  updateCharacterService.mockReset().mockResolvedValue(apiOk(masterCharacter()));
});

function setup(open: ActionModalKind, { character = masterCharacter({ id: 7, name: 'Goblin' }), sourceCharacterId }: { character?: ICharacterMaster | null; sourceCharacterId?: number | null } = {}) {
  const onClose = vi.fn();
  const onApplied = vi.fn();
  const view = renderWithProviders(
    <ActionModals
      code="ABC"
      character={character}
      open={open}
      onClose={onClose}
      onApplied={onApplied}
      sourceCharacterId={sourceCharacterId}
    />,
  );
  const invalidate = vi.spyOn(view.queryClient, 'invalidateQueries');

  return { ...view, onClose, onApplied, invalidate };
}

describe('ActionModals', () => {
  it('sem personagem ou sem modal aberto não renderiza nada', () => {
    setup('dano', { character: null });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    setup(null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dano: aplica a quantidade, invalida o snapshot e fecha', async () => {
    const { onClose, onApplied, invalidate } = setup('dano', { sourceCharacterId: 3 });

    expect(screen.getByText('Aplicar dano em Goblin')).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText('Quantidade'), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar dano' }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(applyCharacterActionService).toHaveBeenCalledWith({ code: 'ABC', characterId: 7, body: { type: 'damage', amount: 5, source_character_id: 3 } });
    expect(onApplied).toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['get-table', 'ABC', 'auto'] });
  });

  it('dano: Enter no campo também aplica; sem origem manda null', async () => {
    setup('dano');

    await userEvent.type(screen.getByPlaceholderText('Quantidade'), '4{Enter}');

    await waitFor(() => expect(applyCharacterActionService).toHaveBeenCalledWith(expect.objectContaining({ body: { type: 'damage', amount: 4, source_character_id: null } })));
  });

  it('cura: botão e Enter aplicam "heal"', async () => {
    setup('cura');

    expect(screen.getByText('Curar Goblin')).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText('Quantidade'), '2{Enter}');
    await waitFor(() => expect(applyCharacterActionService).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar cura' }));
    await waitFor(() => expect(applyCharacterActionService).toHaveBeenCalledTimes(2));

    expect(applyCharacterActionService.mock.calls.map(([args]) => args.body.type)).toEqual(['heal', 'heal']);
  });

  it.each([
    ['vida-extra', 'Vida extra de Goblin', 'Adicionar', 'extra-add'],
    ['vida-extra', 'Vida extra de Goblin', 'Retirar', 'extra-remove'],
    ['mana', 'Mana de Goblin', 'Restaurar', 'mana-restore'],
    ['mana', 'Mana de Goblin', 'Gastar', 'mana-spend'],
  ] as const)('%s: "%s" → botão %s envia %s', async (kind, title, button, type) => {
    setup(kind);

    expect(screen.getByText(title)).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText('Quantidade'), '3');
    await userEvent.click(screen.getByRole('button', { name: button }));

    await waitFor(() => expect(applyCharacterActionService).toHaveBeenCalledWith(expect.objectContaining({ body: { type, amount: 3, source_character_id: null } })));
  });

  it('mana mostra o valor atual', () => {
    setup('mana', { character: masterCharacter({ has_mana: true, mana_current: 2, mana_max: 5 }) });

    expect(screen.getByText('Atual: 2/5')).toBeInTheDocument();
  });

  it('quantidade vazia vai como 0 (o servidor responde 422)', async () => {
    applyCharacterActionService.mockRejectedValueOnce(apiError('Informe um valor maior que zero.'));

    setup('dano');

    await userEvent.click(screen.getByRole('button', { name: 'Aplicar dano' }));

    expect(await screen.findByText('Informe um valor maior que zero.')).toBeInTheDocument();
    expect(applyCharacterActionService).toHaveBeenCalledWith(expect.objectContaining({ body: expect.objectContaining({ amount: 0 }) }));
  });

  it('erro sem mensagem da API usa o texto padrão e pode ser dispensado', async () => {
    applyCharacterActionService.mockRejectedValueOnce(new Error('rede'));

    const { onClose } = setup('cura');

    await userEvent.click(screen.getByRole('button', { name: 'Aplicar cura' }));

    expect(await screen.findByText('Não foi possível aplicar a ação. Tente novamente.')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: '✕' }));

    expect(screen.queryByText('Não foi possível aplicar a ação. Tente novamente.')).not.toBeInTheDocument();
  });

  it.each(['dano', 'vida-extra', 'mana', 'estado'] as const)('erro aparece também no modal %s', async (kind) => {
    applyCharacterActionService.mockRejectedValueOnce(apiError('Falhou'));
    updateCharacterService.mockRejectedValueOnce(apiError('Falhou'));

    setup(kind);

    const trigger = kind === 'estado'
      ? screen.getByRole('button', { name: 'Preso' })
      : screen.getAllByRole('button').find((b) => /Aplicar dano|Adicionar|Restaurar/.test(b.textContent ?? ''))!;

    await userEvent.click(trigger);

    expect(await screen.findByText('Falhou')).toBeInTheDocument();
  });

  it('setas navegam entre campo e botões', () => {
    setup('vida-extra');

    const field = screen.getByPlaceholderText('Quantidade');
    const add = screen.getByRole('button', { name: 'Adicionar' });
    const remove = screen.getByRole('button', { name: 'Retirar' });

    fireEvent.keyDown(field, { key: 'ArrowDown' });

    expect(add).toHaveFocus();

    fireEvent.keyDown(add, { key: 'ArrowDown' });

    expect(remove).toHaveFocus();

    fireEvent.keyDown(remove, { key: 'ArrowUp' });

    expect(add).toHaveFocus();

    fireEvent.keyDown(add, { key: 'ArrowUp' });

    expect(field).toHaveFocus();

    // Seta para cima no campo, para baixo no último botão e teclas que não são setas
    // não movem o foco.
    fireEvent.keyDown(field, { key: 'ArrowUp' });
    fireEvent.keyDown(remove, { key: 'ArrowDown' });
    fireEvent.keyDown(add, { key: 'Tab' });
    fireEvent.keyDown(field, { key: 'a' });

    expect(field).toHaveFocus();
  });

  it.each([
    ['dano', 'Aplicar dano'],
    ['cura', 'Aplicar cura'],
    ['mana', 'Restaurar'],
  ] as const)('setas no modal %s', (kind, buttonName) => {
    setup(kind);

    const field = screen.getByPlaceholderText('Quantidade');
    const button = screen.getByRole('button', { name: buttonName });

    fireEvent.keyDown(field, { key: 'ArrowDown' });

    expect(button).toHaveFocus();

    fireEvent.keyDown(button, { key: 'ArrowUp' });

    expect(field).toHaveFocus();

    if (kind === 'mana') {
      const spend = screen.getByRole('button', { name: 'Gastar' });

      fireEvent.keyDown(button, { key: 'ArrowDown' });

      expect(spend).toHaveFocus();

      fireEvent.keyDown(spend, { key: 'ArrowUp' });

      expect(button).toHaveFocus();
    }
  });

  describe('estados', () => {
    it('sem origem: cada clique alterna a condição na hora, mantendo o modal aberto', async () => {
      const { onApplied, onClose } = setup('estado', { character: masterCharacter({ id: 7, name: 'Goblin', status_effects: [EStatusEffect.PRESO] }) });

      expect(screen.getByText('Estados de Goblin')).toBeInTheDocument();
      expect(screen.getAllByRole('button').filter((b) => b.querySelector('[data-icon="mingcute:check-line"]'))).toHaveLength(1);
      expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Dormindo' }));
      await waitFor(() => expect(onApplied).toHaveBeenCalledTimes(1));

      expect(updateCharacterService).toHaveBeenCalledWith({ code: 'ABC', characterId: 7, body: { status_effects: ['preso', 'dormindo'], source_character_id: null } });
      expect(onClose).not.toHaveBeenCalled();
    });

    it('cliques rápidos entram em fila e cada um parte do resultado do anterior', async () => {
      const goblin = masterCharacter({ id: 7, status_effects: [] });
      const other = masterCharacter({ id: 8 });
      const queryClient = createTestQueryClient();
      const resolvers: Array<() => void> = [];

      queryClient.setQueryData(['get-table', 'ABC', 'auto'], apiOk({ table: {}, you: { is_master: true }, zones: [], characters: [goblin, other] }));

      // O servidor "responde" na ordem em que liberarmos, devolvendo o que recebeu.
      updateCharacterService.mockImplementation(({ body }) => new Promise((resolve) => {
        resolvers.push(() => resolve(apiOk({ ...goblin, status_effects: body.status_effects })));
      }));

      renderWithProviders(
        <ActionModals
          code="ABC"
          character={goblin}
          open="estado"
          onClose={vi.fn()}
          onApplied={vi.fn()}
        />,
        { queryClient },
      );

      // Três cliques antes de qualquer resposta: as props continuam com `[]`.
      await userEvent.click(screen.getByRole('button', { name: 'Envenenado' }));
      await userEvent.click(screen.getByRole('button', { name: 'Preso' }));
      await userEvent.click(screen.getByRole('button', { name: 'Envenenado' }));

      // Só a primeira requisição sai; as outras esperam a anterior terminar.
      await waitFor(() => expect(updateCharacterService).toHaveBeenCalledTimes(1));

      for (let i = 0; i < 3; i++) {
        await waitFor(() => expect(resolvers).toHaveLength(i + 1));
        resolvers[i]();
      }

      await waitFor(() => expect(updateCharacterService).toHaveBeenCalledTimes(3));
      expect(updateCharacterService.mock.calls.map(([args]) => args.body.status_effects)).toEqual([
        ['envenenado'],
        ['envenenado', 'preso'],
        ['preso'],
      ]);

      // O cache já reflete o último resultado, sem mexer nos outros personagens.
      await waitFor(() => {
        const cached = queryClient.getQueryData<{ data: { characters: Array<{ id: number; status_effects: string[] }> } }>(['get-table', 'ABC', 'auto']);

        expect(cached!.data.characters).toEqual([expect.objectContaining({ id: 7, status_effects: ['preso'] }), other]);
      });
    });

    it('com origem (mira): acumula as escolhas e só envia no Confirmar, depois fecha', async () => {
      const { onClose } = setup('estado', { character: masterCharacter({ id: 7, status_effects: [EStatusEffect.PRESO] }), sourceCharacterId: 2 });

      await userEvent.click(screen.getByRole('button', { name: 'Preso' }));
      await userEvent.click(screen.getByRole('button', { name: 'Sangrando' }));

      expect(updateCharacterService).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(updateCharacterService).toHaveBeenCalledWith({ code: 'ABC', characterId: 7, body: { status_effects: ['sangrando'], source_character_id: 2 } });
    });

    it('erro sem mensagem da API usa o texto padrão', async () => {
      updateCharacterService.mockRejectedValueOnce(new Error('x'));

      setup('estado');

      await userEvent.click(screen.getByRole('button', { name: 'Atordoado' }));

      expect(await screen.findByText('Não foi possível atualizar os estados. Tente novamente.')).toBeInTheDocument();
    });
  });
});
