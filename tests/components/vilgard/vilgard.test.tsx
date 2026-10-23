import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { Chip } from '@/components/vilgard/Chip';
import { ErrorBanner } from '@/components/vilgard/ErrorBanner';
import { Field, FieldNumber, FieldSelect, FieldTextarea } from '@/components/vilgard/Field';
import { IconButton } from '@/components/vilgard/IconButton';
import { Switch } from '@/components/vilgard/Switch';
import { renderWithProviders } from '../../support/render';

describe('Chip', () => {
  it('mostra ícone e texto, aplica a cor e remove pelo ✕', async () => {
    const onRemove = vi.fn();

    renderWithProviders(
      <Chip
        color="#b06868"
        icon={<i data-testid="icone" />}
        onRemove={onRemove}
      >
        Sangrando
      </Chip>,
    );

    const chip = screen.getByText('Sangrando').parentElement!;

    expect(chip.style.getPropertyValue('--cond-color')).toBe('#b06868');
    expect(screen.getByTestId('icone')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '✕' }));

    expect(onRemove).toHaveBeenCalled();
  });

  it('sem cor nem onRemove, não tem estilo nem botão', () => {
    renderWithProviders(
      <Chip>
        Preso
      </Chip>,
    );

    expect(screen.getByText('Preso').parentElement!.getAttribute('style')).toBeNull();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('ErrorBanner', () => {
  it('mostra a mensagem e dispensa pelo ✕', async () => {
    const onDismiss = vi.fn();

    renderWithProviders(
      <ErrorBanner
        message="Deu ruim"
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByText('Deu ruim')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button'));

    expect(onDismiss).toHaveBeenCalled();
  });

  it('sem onDismiss não tem botão', () => {
    renderWithProviders(<ErrorBanner message="x" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('IconButton', () => {
  it('é um botão type=button que junta classes e repassa props', async () => {
    const onClick = vi.fn();

    renderWithProviders(
      <IconButton
        icon="✕"
        title="Fechar"
        className="extra"
        onClick={onClick}
      />,
    );

    const button = screen.getByTitle('Fechar');

    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('extra', 'cursor-pointer');

    await userEvent.click(button);

    expect(onClick).toHaveBeenCalled();
  });
});

describe('Switch', () => {
  it('reflete checked e chama onChange', async () => {
    const onChange = vi.fn();

    renderWithProviders(
      <Switch
        checked
        onChange={onChange}
      />,
    );

    expect(screen.getByRole('switch')).toBeChecked();

    await userEvent.click(screen.getByRole('switch'));

    expect(onChange).toHaveBeenCalled();
  });
});

describe('Field*', () => {
  it('repassam ref e props para os inputs do Mantine', () => {
    const textRef = createRef<HTMLInputElement>();
    const numberRef = createRef<HTMLInputElement>();
    const selectRef = createRef<HTMLSelectElement>();
    const areaRef = createRef<HTMLTextAreaElement>();

    renderWithProviders(
      <>
        <Field
          ref={textRef}
          aria-label="texto"
        />

        <FieldNumber
          ref={numberRef}
          aria-label="número"
        />

        <FieldSelect
          ref={selectRef}
          aria-label="opção"
          data={['a']}
        />

        <FieldTextarea
          ref={areaRef}
          aria-label="área"
        />
      </>,
    );

    expect(textRef.current).toBe(screen.getByLabelText('texto'));
    expect(numberRef.current).toBe(screen.getByLabelText('número'));
    expect(selectRef.current).toBe(screen.getByLabelText('opção'));
    expect(areaRef.current).toBe(screen.getByLabelText('área'));
  });
});
