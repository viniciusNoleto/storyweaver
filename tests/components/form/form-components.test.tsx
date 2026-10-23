import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Form } from '@/components/form/Form';
import { FormButton } from '@/components/form/Button';
import { FormTextInput } from '@/components/form/TextInput';
import { FormNumberInput } from '@/components/form/Number';
import { FormSelect } from '@/components/form/Select';
import { FormSwitch } from '@/components/form/Switch';
import { FormModal } from '@/components/form/Modal';
import { renderWithProviders } from '../../support/render';

describe('Form', () => {
  it('previne o submit nativo e chama onSubmit sem argumentos', () => {
    const onSubmit = vi.fn();

    renderWithProviders(
      <Form
        onSubmit={onSubmit}
        aria-label="form"
      >
        <button type="submit">
          Enviar
        </button>
      </Form>,
    );

    const event = new Event('submit', { bubbles: true, cancelable: true });

    screen.getByRole('form').dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith();
  });

  it('funciona sem onSubmit', () => {
    renderWithProviders(
      <Form aria-label="form">
        <span>
          x
        </span>
      </Form>,
    );

    expect(() => fireEvent.submit(screen.getByRole('form'))).not.toThrow();
  });
});

describe('FormButton', () => {
  it('renderiza children, label ou só o ícone, nessa prioridade', () => {
    renderWithProviders(
      <>
        <FormButton label="ignorado">
          Filho
        </FormButton>

        <FormButton label="Rótulo" />

        <FormButton
          icon="mingcute:check-line"
          aria-label="só ícone"
        />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Filho' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rótulo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'só ícone' }).querySelector('[data-icon="mingcute:check-line"]')).not.toBeNull();
  });

  it('ícones da esquerda/direita e seções do Mantine', () => {
    renderWithProviders(
      <>
        <FormButton
          leftIcon="lucide:plus"
          rightIcon="lucide:minus"
        >
          A
        </FormButton>

        <FormButton
          leftSection={<i data-testid="left" />}
          rightSection={<i data-testid="right" />}
        >
          B
        </FormButton>

        <FormButton aria-label="vazio" />
      </>,
    );

    const a = screen.getByRole('button', { name: 'A' });

    expect(a.querySelector('[data-icon="lucide:plus"]')).not.toBeNull();
    expect(a.querySelector('[data-icon="lucide:minus"]')).not.toBeNull();
    expect(screen.getByTestId('left')).toBeInTheDocument();
    expect(screen.getByTestId('right')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'vazio' })).not.toHaveTextContent(/./);
    expect(screen.getByRole('button', { name: 'vazio' }).querySelector('[data-icon]')).toBeNull();
  });

  it('modo link vira <a> com href/target/rel', () => {
    renderWithProviders(
      <FormButton
        link
        href="/tables"
        target="_blank"
        rel="noreferrer"
      >
        Ir
      </FormButton>,
    );

    const link = screen.getByRole('link', { name: 'Ir' });

    expect(link).toHaveAttribute('href', '/tables');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('com tooltip, mostra o texto ao passar o mouse e repassa o clique', async () => {
    const onClick = vi.fn();

    renderWithProviders(
      <FormButton
        tooltip="Dica"
        onClick={onClick}
      >
        Botão
      </FormButton>,
    );

    await userEvent.hover(screen.getByRole('button', { name: 'Botão' }));

    expect(await screen.findByText('Dica')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Botão' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('FormTextInput', () => {
  it('onChange recebe a string (com trim opcional) e valida após mudar o valor e no blur', async () => {
    const onChange = vi.fn();
    const onValidate = vi.fn();
    const { rerender } = renderWithProviders(
      <FormTextInput
        aria-label="nome"
        value=""
        onChange={onChange}
        onValidate={onValidate}
        trim
      />,
    );

    expect(onValidate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('nome'), { target: { value: '  Ana  ' } });

    expect(onChange).toHaveBeenCalledWith('Ana');

    rerender(
      <FormTextInput
        aria-label="nome"
        value="Ana"
        onChange={onChange}
        onValidate={onValidate}
        trim
      />,
    );

    expect(onValidate).toHaveBeenCalledTimes(1);

    fireEvent.blur(screen.getByLabelText('nome'));

    expect(onValidate).toHaveBeenCalledTimes(2);
  });

  it('sem trim mantém espaços; sem handlers não quebra', () => {
    const onChange = vi.fn();

    renderWithProviders(
      <>
        <FormTextInput
          aria-label="a"
          onChange={onChange}
        />

        <FormTextInput aria-label="b" />
      </>,
    );

    fireEvent.change(screen.getByLabelText('a'), { target: { value: ' x ' } });
    fireEvent.change(screen.getByLabelText('b'), { target: { value: 'y' } });

    expect(onChange).toHaveBeenCalledWith(' x ');
  });
});

describe('FormNumberInput', () => {
  it('onChange recebe number; vazio vira 0', () => {
    const onChange = vi.fn();
    const onValidate = vi.fn();
    const { rerender } = renderWithProviders(
      <FormNumberInput
        aria-label="vida"
        value={1}
        onChange={onChange}
        onValidate={onValidate}
      />,
    );

    fireEvent.change(screen.getByLabelText('vida'), { target: { value: '12' } });

    expect(onChange).toHaveBeenLastCalledWith(12);

    fireEvent.change(screen.getByLabelText('vida'), { target: { value: '' } });

    expect(onChange).toHaveBeenLastCalledWith(0);

    rerender(
      <FormNumberInput
        aria-label="vida"
        value={12}
        onChange={onChange}
        onValidate={onValidate}
      />,
    );

    expect(onValidate).toHaveBeenCalled();
  });

  it('sem handlers não quebra', () => {
    renderWithProviders(<FormNumberInput aria-label="n" />);

    expect(() => fireEvent.change(screen.getByLabelText('n'), { target: { value: '3' } })).not.toThrow();
  });
});

describe('FormSelect', () => {
  it('lista as opções e onChange recebe o value escolhido', async () => {
    const onChange = vi.fn();
    const onValidate = vi.fn();
    const data = [{ value: 'PC', label: 'Jogador' }, { value: 'NPC', label: 'NPC' }];
    const { rerender } = renderWithProviders(
      <FormSelect
        aria-label="tipo"
        data={data}
        value="PC"
        onChange={onChange}
        onValidate={onValidate}
      />,
    );

    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Jogador', 'NPC']);

    await userEvent.selectOptions(screen.getByLabelText('tipo'), 'NPC');

    expect(onChange).toHaveBeenCalledWith('NPC');

    rerender(
      <FormSelect
        aria-label="tipo"
        data={data}
        value="NPC"
        onChange={onChange}
        onValidate={onValidate}
      />,
    );

    expect(onValidate).toHaveBeenCalled();
  });

  it('sem handlers não quebra', async () => {
    renderWithProviders(
      <FormSelect
        aria-label="t"
        data={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]}
      />,
    );

    await userEvent.selectOptions(screen.getByLabelText('t'), 'b');

    expect(screen.getByLabelText('t')).toHaveValue('b');
  });
});

describe('FormSwitch', () => {
  it('onChange recebe o boolean e valida ao mudar', async () => {
    const onChange = vi.fn();
    const onValidate = vi.fn();
    const { rerender } = renderWithProviders(
      <FormSwitch
        aria-label="visível"
        value={false}
        onChange={onChange}
        onValidate={onValidate}
      />,
    );

    await userEvent.click(screen.getByLabelText('visível'));

    expect(onChange).toHaveBeenCalledWith(true);

    rerender(
      <FormSwitch
        aria-label="visível"
        value
        onChange={onChange}
        onValidate={onValidate}
      />,
    );

    expect(screen.getByLabelText('visível')).toBeChecked();
    expect(onValidate).toHaveBeenCalled();
  });

  it('sem handlers não quebra', async () => {
    renderWithProviders(<FormSwitch aria-label="s" />);

    await expect(userEvent.click(screen.getByLabelText('s'))).resolves.not.toThrow();
  });
});

describe('FormModal', () => {
  it('só renderiza o conteúdo aberto e fecha pelo overlay', async () => {
    const onClose = vi.fn();
    const { rerender } = renderWithProviders(
      <FormModal
        open={false}
        onClose={onClose}
      >
        <p>
          Conteúdo
        </p>
      </FormModal>,
    );

    expect(screen.queryByText('Conteúdo')).not.toBeInTheDocument();

    rerender(
      <FormModal
        open
        onClose={onClose}
        accentColor="#ff0000"
        contentClassName="extra"
      >
        <p>
          Conteúdo
        </p>
      </FormModal>,
    );

    expect(screen.getByText('Conteúdo')).toBeInTheDocument();
    expect(screen.getByText('Conteúdo').closest('.extra')).not.toBeNull();

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });

  it('aplica as larguras de wide e wizard', () => {
    renderWithProviders(
      <>
        <FormModal
          open
          onClose={() => {}}
          wide
        >
          <p>
            Largo
          </p>
        </FormModal>

        <FormModal
          open
          onClose={() => {}}
          wizard
        >
          <p>
            Assistente
          </p>
        </FormModal>
      </>,
    );

    expect(screen.getByText('Largo').closest('[class*="420px"]')).not.toBeNull();
    expect(screen.getByText('Assistente').closest('[class*="680px"]')).not.toBeNull();
  });
});
