import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RandomNameButton } from '@/resources/character/components/RandomNameButton';
import { AddCharacterMenu } from '@/resources/character/components/AddCharacterMenu';
import { ImageUploadInput } from '@/resources/character/components/ImageUploadInput';
import { apiOk, renderWithProviders } from '../../support/render';

const uploadCharacterImageService = vi.hoisted(() => vi.fn());

vi.mock('@/resources/character/services/uploadCharacterImage', () => ({ uploadCharacterImageService }));

vi.mock('@/resources/character/data/FantasyNames', () => ({
  pickRandomFantasyName: (gender: string) => (gender === 'male' ? 'Aldric' : 'Isolde'),
}));

beforeEach(() => {
  uploadCharacterImageService.mockReset();
});

describe('RandomNameButton', () => {
  it('abre o seletor de gênero e devolve um nome sorteado', async () => {
    const onPick = vi.fn();

    renderWithProviders(<RandomNameButton onPick={onPick} />);

    expect(screen.queryByTitle('Nome masculino')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTitle('Gerar nome aleatório'));
    await userEvent.click(screen.getByTitle('Nome masculino'));

    expect(onPick).toHaveBeenLastCalledWith('Aldric');
    expect(screen.queryByTitle('Nome masculino')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTitle('Gerar nome aleatório'));
    await userEvent.click(screen.getByTitle('Nome feminino'));

    expect(onPick).toHaveBeenLastCalledWith('Isolde');
  });

  it('fecha ao clicar fora ou ao clicar de novo no botão', async () => {
    renderWithProviders(
      <>
        <RandomNameButton onPick={vi.fn()} />

        <p>
          Fora
        </p>
      </>,
    );

    await userEvent.click(screen.getByTitle('Gerar nome aleatório'));
    fireEvent.mouseDown(screen.getByTitle('Nome feminino'));

    expect(screen.getByTitle('Nome feminino')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByText('Fora'));

    expect(screen.queryByTitle('Nome feminino')).not.toBeInTheDocument();

    await userEvent.click(screen.getByTitle('Gerar nome aleatório'));
    await userEvent.click(screen.getByTitle('Gerar nome aleatório'));

    expect(screen.queryByTitle('Nome feminino')).not.toBeInTheDocument();
  });

  it('não tira o foco do campo ao ser clicado (evita blur e validação no meio do clique)', async () => {
    renderWithProviders(
      <>
        <input aria-label="nome" />

        <RandomNameButton onPick={vi.fn()} />
      </>,
    );

    const input = screen.getByLabelText('nome');

    input.focus();

    expect(fireEvent.mouseDown(screen.getByTitle('Gerar nome aleatório'))).toBe(false);

    await userEvent.click(screen.getByTitle('Gerar nome aleatório'));

    expect(input).toHaveFocus();
    expect(fireEvent.mouseDown(screen.getByTitle('Nome masculino'))).toBe(false);
  });
});

describe('AddCharacterMenu', () => {
  function setup() {
    const onCreateNew = vi.fn();
    const onUseSaved = vi.fn();

    renderWithProviders(
      <AddCharacterMenu
        onCreateNew={onCreateNew}
        onUseSaved={onUseSaved}
      />,
    );

    return { onCreateNew, onUseSaved };
  }

  it('Personagem → Criar novo', async () => {
    const { onCreateNew, onUseSaved } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect(screen.getByText('O que você quer adicionar à mesa?')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Personagem/ }));

    expect(screen.getByText('Adicionar Personagem')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Criar novo/ }));

    expect(onCreateNew).toHaveBeenCalledWith('character');
    expect(onUseSaved).not.toHaveBeenCalled();
    expect(screen.queryByText('Adicionar Personagem')).not.toBeInTheDocument();
  });

  it('NPC → Usar um personagem salvo', async () => {
    const { onUseSaved } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    await userEvent.click(screen.getByRole('button', { name: /NPC/ }));

    expect(screen.getByText('Adicionar NPC')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Usar um personagem salvo/ }));

    expect(onUseSaved).toHaveBeenCalledWith('npc');
  });

  it('Voltar retorna à escolha de tipo; ✕ fecha e reinicia o fluxo', async () => {
    setup();

    await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    await userEvent.click(screen.getByRole('button', { name: /NPC/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(screen.getByText('O que você quer adicionar à mesa?')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Personagem/ }));
    await userEvent.click(screen.getByRole('button', { name: '✕' }));

    expect(screen.queryByText('Adicionar Personagem')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect(screen.getByText('O que você quer adicionar à mesa?')).toBeInTheDocument();
  });
});

describe('ImageUploadInput', () => {
  it('sem imagem mostra "Foto"; ao escolher um arquivo, envia e devolve a URL', async () => {
    const onChange = vi.fn();

    uploadCharacterImageService.mockResolvedValue(apiOk({ url: '/uploads/characters/a.png' }));

    const { container } = renderWithProviders(
      <ImageUploadInput
        value=""
        onChange={onChange}
      />,
    );

    expect(screen.getByText('Foto')).toBeInTheDocument();

    const file = new File(['x'], 'a.png', { type: 'image/png' });

    await userEvent.upload(container.querySelector('input[type="file"]') as HTMLInputElement, file);

    await waitFor(() => expect(onChange).toHaveBeenCalledWith('/uploads/characters/a.png'));
    expect(uploadCharacterImageService).toHaveBeenCalledWith({ file });
  });

  it('com imagem mostra o retrato', () => {
    renderWithProviders(
      <ImageUploadInput
        value="/uploads/characters/b.png"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('img', { name: 'Retrato' })).toHaveAttribute('src', '/uploads/characters/b.png');
  });

  it('aceita arrastar e soltar um arquivo, com feedback visual', async () => {
    const onChange = vi.fn();

    uploadCharacterImageService.mockResolvedValue(apiOk({ url: '/u.png' }));

    renderWithProviders(
      <ImageUploadInput
        value=""
        onChange={onChange}
      />,
    );

    const dropZone = screen.getByText('Foto').parentElement!;
    const file = new File(['x'], 'b.png', { type: 'image/png' });

    fireEvent.dragOver(dropZone);

    expect(dropZone).toHaveClass('opacity-70');

    fireEvent.dragLeave(dropZone);

    expect(dropZone).toHaveClass('opacity-100');

    fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });

    await waitFor(() => expect(onChange).toHaveBeenCalledWith('/u.png'));
  });

  it('soltar sem arquivo não envia nada', () => {
    renderWithProviders(
      <ImageUploadInput
        value=""
        onChange={vi.fn()}
      />,
    );

    fireEvent.drop(screen.getByText('Foto').parentElement!, { dataTransfer: { files: [] } });

    expect(uploadCharacterImageService).not.toHaveBeenCalled();
  });
});
