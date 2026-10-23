import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SaveCharacterTemplatePrompt, type SaveCharacterTemplateCandidate } from '@/resources/character/components/SaveCharacterTemplatePrompt';
import { CharacterTemplatePicker } from '@/resources/character/components/CharacterTemplatePicker';
import type { ICharacterTemplate } from '@/resources/character/models/CharacterTemplate';
import { apiError, apiOk, masterCharacter, renderWithProviders } from '../../support/render';

const createCharacterTemplateService = vi.hoisted(() => vi.fn());
const getCharacterTemplatesService = vi.hoisted(() => vi.fn());
const deleteCharacterTemplateService = vi.hoisted(() => vi.fn());
const createCharacterService = vi.hoisted(() => vi.fn());

vi.mock('@/resources/character/services/createCharacterTemplate', () => ({ createCharacterTemplateService }));
vi.mock('@/resources/character/services/deleteCharacterTemplate', () => ({ deleteCharacterTemplateService }));
vi.mock('@/resources/character/services/createCharacter', () => ({ createCharacterService }));
vi.mock('@/resources/character/services/getCharacterTemplates', () => ({
  getCharacterTemplatesService,
  GET_CHARACTER_TEMPLATES_KEY: (kind: string) => ['get-character-templates', kind],
}));

beforeEach(() => {
  createCharacterTemplateService.mockReset();
  getCharacterTemplatesService.mockReset();
  deleteCharacterTemplateService.mockReset();
  createCharacterService.mockReset();
});

const candidate: SaveCharacterTemplateCandidate = { kind: 'character', name: 'Aldric', image_url: null, hp_max: 10, has_mana: true, mana_max: 3 };

describe('SaveCharacterTemplatePrompt', () => {
  function setup(value: SaveCharacterTemplateCandidate | null = candidate) {
    const onDone = vi.fn();

    renderWithProviders(
      <SaveCharacterTemplatePrompt
        candidate={value}
        onDone={onDone}
      />,
    );

    return { onDone };
  }

  it('sem candidato não aparece', () => {
    setup(null);

    expect(screen.queryByText('Salvar para reutilização futura?')).not.toBeInTheDocument();
  });

  it('"Sim, salvar" grava o molde e fecha', async () => {
    createCharacterTemplateService.mockResolvedValue(apiOk({ id: 1 }));

    const { onDone } = setup();

    expect(screen.getByText(/Guardar "Aldric" como um molde/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Sim, salvar' }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(createCharacterTemplateService).toHaveBeenCalledWith({ body: candidate });
  });

  it('"Não, obrigado" fecha sem salvar', async () => {
    const { onDone } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Não, obrigado' }));

    expect(onDone).toHaveBeenCalled();
    expect(createCharacterTemplateService).not.toHaveBeenCalled();
  });

  it('mostra erro da API ou o padrão, sem fechar', async () => {
    createCharacterTemplateService.mockRejectedValueOnce(apiError('Informe o nome do personagem.')).mockRejectedValueOnce(new Error('x'));

    const { onDone } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Sim, salvar' }));

    expect(await screen.findByText('Informe o nome do personagem.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '✕' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sim, salvar' }));

    expect(await screen.findByText('Não foi possível salvar o personagem. Tente novamente.')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe('CharacterTemplatePicker', () => {
  const templates: ICharacterTemplate[] = [
    { id: 1, kind: 'npc', name: 'Taverneiro', image_url: '/t.png', hp_max: 6, has_mana: false, mana_max: 0, created_at: null },
    { id: 2, kind: 'npc', name: 'Bruxa', image_url: null, hp_max: 9, has_mana: true, mana_max: 4, created_at: null },
  ];

  function setup({ opened = true, kind = 'npc' as const } = {}) {
    const onCancel = vi.fn();
    const onCreated = vi.fn();
    const view = renderWithProviders(
      <CharacterTemplatePicker
        code="ABC"
        kind={kind}
        opened={opened}
        onCancel={onCancel}
        onCreated={onCreated}
      />,
    );

    return { ...view, onCancel, onCreated };
  }

  it('fechado não busca nada', () => {
    setup({ opened: false });

    expect(getCharacterTemplatesService).not.toHaveBeenCalled();
  });

  it('mostra carregando, depois a lista com vida e mana', async () => {
    getCharacterTemplatesService.mockResolvedValue(apiOk(templates));

    setup();

    expect(screen.getByText('Carregando...')).toBeInTheDocument();
    expect(await screen.findByText('Taverneiro')).toBeInTheDocument();
    expect(screen.getByText('Vida: 6')).toBeInTheDocument();
    expect(screen.getByText('Vida: 9 · Mana: 4')).toBeInTheDocument();
    expect(getCharacterTemplatesService).toHaveBeenCalledWith(expect.objectContaining({ kind: 'npc' }));
  });

  it('lista vazia avisa que não há salvos', async () => {
    getCharacterTemplatesService.mockResolvedValue(apiOk([]));

    setup();

    expect(await screen.findByText('Nenhum personagem salvo ainda.')).toBeInTheDocument();
  });

  it('escolher um NPC salvo cria a ficha "limpa" (vida e mana cheias) na mesa', async () => {
    const created = masterCharacter({ id: 33 });

    getCharacterTemplatesService.mockResolvedValue(apiOk(templates));
    createCharacterService.mockResolvedValue(apiOk(created));

    const { onCreated } = setup();

    await userEvent.click(await screen.findByText('Bruxa'));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created));
    expect(createCharacterService).toHaveBeenCalledWith({
      code: 'ABC',
      body: { name: 'Bruxa', image_url: null, type: 'NPC', hp_current: 9, hp_max: 9, has_mana: true, mana_current: 4, mana_max: 4 },
    });
  });

  it('personagem salvo do tipo "character" vira PC', async () => {
    getCharacterTemplatesService.mockResolvedValue(apiOk([{ ...templates[0], kind: 'character' }]));
    createCharacterService.mockResolvedValue(apiOk(masterCharacter()));

    setup({ kind: 'character' as never });

    await userEvent.click(await screen.findByText('Taverneiro'));

    await waitFor(() => expect(createCharacterService).toHaveBeenCalledWith(expect.objectContaining({ body: expect.objectContaining({ type: 'PC' }) })));
  });

  it('remover um salvo apaga e recarrega a lista', async () => {
    getCharacterTemplatesService.mockResolvedValueOnce(apiOk(templates)).mockResolvedValueOnce(apiOk([templates[1]]));
    deleteCharacterTemplateService.mockResolvedValue(apiOk(null));

    setup();

    await screen.findByText('Taverneiro');
    await userEvent.click(screen.getAllByTitle('Remover dos salvos')[0]);

    await waitFor(() => expect(screen.queryByText('Taverneiro')).not.toBeInTheDocument());
    expect(deleteCharacterTemplateService).toHaveBeenCalledWith({ templateId: 1 });
  });

  it('erros de criar e de remover aparecem (mensagem da API ou padrão)', async () => {
    getCharacterTemplatesService.mockResolvedValue(apiOk(templates));
    createCharacterService.mockRejectedValueOnce(apiError('Mesa não encontrada.')).mockRejectedValueOnce(new Error('x'));
    deleteCharacterTemplateService.mockRejectedValueOnce(apiError('Personagem salvo não encontrado.')).mockRejectedValueOnce(new Error('x'));

    setup();

    await userEvent.click(await screen.findByText('Bruxa'));

    expect(await screen.findByText('Mesa não encontrada.')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Bruxa'));

    expect(await screen.findByText('Não foi possível adicionar o personagem. Tente novamente.')).toBeInTheDocument();

    await userEvent.click(screen.getAllByTitle('Remover dos salvos')[0]);

    expect(await screen.findByText('Personagem salvo não encontrado.')).toBeInTheDocument();

    await userEvent.click(screen.getAllByTitle('Remover dos salvos')[0]);

    expect(await screen.findByText('Não foi possível remover o personagem salvo.')).toBeInTheDocument();

    const dismiss = screen.getAllByRole('button', { name: '✕' });

    await userEvent.click(dismiss[dismiss.length - 1]);

    expect(screen.queryByText('Não foi possível remover o personagem salvo.')).not.toBeInTheDocument();
  });

  it('✕ do cabeçalho cancela', async () => {
    getCharacterTemplatesService.mockResolvedValue(apiOk([]));

    const { onCancel } = setup();

    await userEvent.click(screen.getByRole('button', { name: '✕' }));

    expect(onCancel).toHaveBeenCalled();
  });
});
