import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateCharacterModal } from '@/resources/character/components/CreateCharacterModal';
import { CreateNpcModal } from '@/resources/character/components/CreateNpcModal';
import { CharacterEditModal } from '@/resources/character/components/CharacterEditModal';
import { apiError, apiOk, masterCharacter, renderWithProviders } from '../../support/render';

const createCharacterService = vi.hoisted(() => vi.fn());
const updateCharacterService = vi.hoisted(() => vi.fn());
const uploadCharacterImageService = vi.hoisted(() => vi.fn());

vi.mock('@/resources/character/services/createCharacter', () => ({ createCharacterService }));
vi.mock('@/resources/character/services/updateCharacter', () => ({ updateCharacterService }));
vi.mock('@/resources/character/services/uploadCharacterImage', () => ({ uploadCharacterImageService }));
vi.mock('@/resources/character/data/FantasyNames', () => ({ pickRandomFantasyName: () => 'Isolde' }));

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  createCharacterService.mockReset();
  updateCharacterService.mockReset();
  uploadCharacterImageService.mockReset().mockResolvedValue(apiOk({ url: '/uploads/characters/r.png' }));
});

function numberField(label: string) {
  return screen.getByText(label).closest('label')!.querySelector('input')!;
}

describe('CreateCharacterModal', () => {
  function setup(opened = true) {
    const onCancel = vi.fn();
    const onCreated = vi.fn();
    const view = renderWithProviders(
      <CreateCharacterModal
        code="ABC"
        opened={opened}
        onCancel={onCancel}
        onCreated={onCreated}
      />,
    );

    return { ...view, onCancel, onCreated };
  }

  it('fechado não renderiza', () => {
    setup(false);

    expect(screen.queryByText('Novo Personagem')).not.toBeInTheDocument();
  });

  it('valida o nome obrigatório antes de enviar', async () => {
    setup();

    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(await screen.findByText('Informe o nome do personagem.')).toBeInTheDocument();
    expect(createCharacterService).not.toHaveBeenCalled();
  });

  it('cria PC com vida/mana cheias, foto enviada e mana ligada quando > 0', async () => {
    const created = masterCharacter({ id: 5, name: 'Aldric' });

    createCharacterService.mockResolvedValue(apiOk(created));

    const { onCreated, container } = setup();

    await userEvent.type(screen.getByPlaceholderText('Nome do personagem *'), 'Aldric');
    await userEvent.upload(container.ownerDocument.querySelector('input[type="file"]') as HTMLInputElement, new File(['x'], 'r.png', { type: 'image/png' }));
    await screen.findByRole('img', { name: 'Retrato' });

    fireEvent.change(numberField('Vida máxima'), { target: { value: '12' } });
    fireEvent.change(numberField('Mana máxima'), { target: { value: '3' } });

    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created));
    expect(createCharacterService).toHaveBeenCalledWith({
      code: 'ABC',
      body: { name: 'Aldric', image_url: '/uploads/characters/r.png', type: 'PC', hp_current: 12, hp_max: 12, has_mana: true, mana_current: 3, mana_max: 3 },
    });
  });

  it('sem mana nem foto, manda has_mana false e image_url null', async () => {
    createCharacterService.mockResolvedValue(apiOk(masterCharacter()));

    setup();

    await userEvent.type(screen.getByPlaceholderText('Nome do personagem *'), 'Bram');
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    await waitFor(() => expect(createCharacterService).toHaveBeenCalledWith({
      code: 'ABC',
      body: expect.objectContaining({ name: 'Bram', image_url: null, has_mana: false, mana_max: 0, hp_max: 1 }),
    }));
  });

  it('mostra o erro da API (ou o padrão) e permite dispensar', async () => {
    createCharacterService.mockRejectedValueOnce(apiError('Mesa não encontrada.')).mockRejectedValueOnce(new Error('rede'));

    setup();

    await userEvent.type(screen.getByPlaceholderText('Nome do personagem *'), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(await screen.findByText('Mesa não encontrada.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '✕' }));
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(await screen.findByText('Não foi possível criar o personagem. Tente novamente.')).toBeInTheDocument();
  });

  it('cancelar (Esc) limpa o formulário e avisa o pai', async () => {
    const { onCancel } = setup();

    await userEvent.type(screen.getByPlaceholderText('Nome do personagem *'), 'Rascunho');
    await userEvent.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalled();
    expect(screen.getByPlaceholderText('Nome do personagem *')).toHaveValue('');
  });
});

describe('CreateNpcModal', () => {
  function setup() {
    const onCancel = vi.fn();
    const onCreated = vi.fn();

    renderWithProviders(
      <CreateNpcModal
        code="ABC"
        opened
        onCancel={onCancel}
        onCreated={onCreated}
      />,
    );

    return { onCancel, onCreated };
  }

  it('valida o nome do NPC', async () => {
    setup();

    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(await screen.findByText('Informe o nome do NPC.')).toBeInTheDocument();
  });

  it('cria NPC oculto por padrão; nome aleatório e visibilidade ligada', async () => {
    const created = masterCharacter({ type: 'NPC' });

    createCharacterService.mockResolvedValue(apiOk(created));

    const { onCreated } = setup();

    expect(screen.getByRole('switch')).not.toBeChecked();

    await userEvent.click(screen.getByTitle('Gerar nome aleatório'));
    await userEvent.click(screen.getByTitle('Nome feminino'));

    expect(screen.getByPlaceholderText('Nome do NPC *')).toHaveValue('Isolde');

    await userEvent.click(screen.getByRole('switch'));
    fireEvent.change(numberField('Vida máxima'), { target: { value: '7' } });
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created));
    expect(createCharacterService).toHaveBeenCalledWith({
      code: 'ABC',
      body: { name: 'Isolde', image_url: null, type: 'NPC', hp_current: 7, hp_max: 7, visible: true },
    });
  });

  it('erro da API ou padrão; cancelar avisa o pai', async () => {
    createCharacterService.mockRejectedValueOnce(new Error('rede'));

    const { onCancel } = setup();

    await userEvent.type(screen.getByPlaceholderText('Nome do NPC *'), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(await screen.findByText('Não foi possível criar o NPC. Tente novamente.')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: '✕' })[0]);

    expect(screen.queryByText('Não foi possível criar o NPC. Tente novamente.')).not.toBeInTheDocument();

    createCharacterService.mockRejectedValueOnce(apiError('Sem divisões.'));
    await userEvent.click(screen.getByRole('button', { name: 'Criar' }));

    expect(await screen.findByText('Sem divisões.')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalled();
  });
});

describe('CharacterEditModal', () => {
  const character = masterCharacter({ id: 9, name: 'Goblin', type: 'Monstro', hp_current: 4, hp_max: 8, mana_current: 1, mana_max: 2, image_url: '/g.png' });

  function setup(props: { open?: boolean; character?: typeof character | null } = {}) {
    const onClose = vi.fn();
    const view = renderWithProviders(
      <CharacterEditModal
        code="ABC"
        open={props.open ?? true}
        character={props.character === undefined ? character : props.character}
        onClose={onClose}
      />,
    );

    return { ...view, onClose };
  }

  it('sem personagem não renderiza', () => {
    setup({ character: null });

    expect(screen.queryByText(/Editar/)).not.toBeInTheDocument();
  });

  it('pré-preenche com os dados do personagem', () => {
    setup();

    expect(screen.getByText('Editar Goblin')).toBeInTheDocument();
    expect(screen.getByText('Nome').closest('label')!.querySelector('input')).toHaveValue('Goblin');
    expect(screen.getByText('Tipo').closest('label')!.querySelector('select')).toHaveValue('Monstro');
    expect(numberField('Vida atual')).toHaveValue('4');
    expect(numberField('Vida máx.')).toHaveValue('8');
    expect(numberField('Mana atual')).toHaveValue('1');
    expect(numberField('Mana máx.')).toHaveValue('2');
    expect(screen.getByRole('img', { name: 'Retrato' })).toHaveAttribute('src', '/g.png');
  });

  it('salva todos os campos, invalida o snapshot e fecha', async () => {
    updateCharacterService.mockResolvedValue(apiOk(character));

    const { onClose, queryClient } = setup();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const nameInput = screen.getByText('Nome').closest('label')!.querySelector('input')!;

    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Rei Goblin');
    await userEvent.selectOptions(screen.getByText('Tipo').closest('label')!.querySelector('select')!, 'NPC');
    fireEvent.change(numberField('Vida atual'), { target: { value: '6' } });
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(updateCharacterService).toHaveBeenCalledWith({
      code: 'ABC',
      characterId: 9,
      body: { name: 'Rei Goblin', image_url: '/g.png', type: 'NPC', hp_max: 8, hp_current: 6, mana_max: 2, mana_current: 1 },
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['get-table', 'ABC', 'auto'] });
  });

  it('valida nome vazio e mostra erro da API ou o padrão', async () => {
    updateCharacterService.mockRejectedValueOnce(apiError('Divisão inválida.')).mockRejectedValueOnce(new Error('x'));

    setup({ character: { ...character, image_url: null } });

    const nameInput = screen.getByText('Nome').closest('label')!.querySelector('input')!;

    await userEvent.clear(nameInput);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Informe o nome.')).toBeInTheDocument();
    expect(updateCharacterService).not.toHaveBeenCalled();

    await userEvent.type(nameInput, 'Ok');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Divisão inválida.')).toBeInTheDocument();
    expect(updateCharacterService).toHaveBeenCalledWith(expect.objectContaining({ body: expect.objectContaining({ image_url: null }) }));

    await userEvent.click(screen.getByRole('button', { name: '✕' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Não foi possível salvar as alterações. Tente novamente.')).toBeInTheDocument();
  });

  it('trocar de personagem recarrega o formulário', () => {
    const { rerender } = setup();

    rerender(
      <CharacterEditModal
        code="ABC"
        open
        character={masterCharacter({ id: 10, name: 'Bram' })}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Nome').closest('label')!.querySelector('input')).toHaveValue('Bram');
  });
});
