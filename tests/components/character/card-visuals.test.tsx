import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { CardCastFx, CardConditionOverlays, CardDangerBadge, CardPortrait, CardReceiveFxOverlay, cardFrontAnimationClass } from '@/resources/character/components/CardEffects';
import { StatusEffectBadge } from '@/resources/character/components/StatusEffectBadge';
import { ManaCrystals } from '@/resources/character/components/ManaCrystals';
import { DisplayCard } from '@/resources/character/components/DisplayCard';
import { EStatusEffect } from '@/resources/character/enums/StatusEffect';
import { displayCharacter, renderedNothing, renderWithProviders, rootElement } from '../../support/render';

describe('cardFrontAnimationClass', () => {
  it.each([
    ['damage', 'fxDamage'],
    ['heal', 'fxGlowGreen'],
    ['extra-add', 'fxJumpUp'],
    ['extra-remove', 'fxJumpDown'],
  ])('efeito de recebimento %s → %s', (fx, keyframe) => {
    expect(cardFrontAnimationClass(fx)).toContain(keyframe);
    expect(cardFrontAnimationClass(fx, true)).toContain(keyframe);
  });

  it('sem efeito: pulso de perigo perto da morte, "respiração" no resto', () => {
    expect(cardFrontAnimationClass(undefined, true)).toContain('dangerPulse');
    expect(cardFrontAnimationClass('cast-dano')).toContain('hpBreathe');
    expect(cardFrontAnimationClass(undefined)).toContain('hpBreathe');
  });
});

describe('CardReceiveFxOverlay / CardCastFx / CardDangerBadge', () => {
  it('overlay só aparece para efeitos de recebimento, com a cor do efeito', () => {
    const { container, rerender } = renderWithProviders(<CardReceiveFxOverlay fxType="damage" />);

    expect(rootElement(container)).toHaveClass('animate-[fxFade_1.1s_ease_forwards]');
    expect(rootElement(container)?.className).toContain('rgba(216,64,64');

    rerender(<CardReceiveFxOverlay fxType="cast-cura" />);

    expect(renderedNothing(container)).toBe(true);

    rerender(<CardReceiveFxOverlay fxType={undefined} />);

    expect(renderedNothing(container)).toBe(true);
  });

  it('cast mostra o ícone com a cor via variável CSS', () => {
    const { container } = renderWithProviders(
      <CardCastFx
        color="#123456"
        icon="mingcute:sword-line"
      />,
    );

    expect(rootElement(container)!.style.getPropertyValue('--cast-color')).toBe('#123456');
    expect(container.querySelector('[data-icon="mingcute:sword-line"]')).not.toBeNull();
  });

  it('badge de perigo é uma caveira', () => {
    const { container } = renderWithProviders(<CardDangerBadge />);

    expect(container.querySelector('[data-icon="mingcute:skull-line"]')).not.toBeNull();
  });
});

describe('CardPortrait', () => {
  it('sem imagem só desenha o fundo', () => {
    renderWithProviders(
      <CardPortrait
        imageUrl={null}
        name="X"
        isDead={false}
        statusEffects={[]}
      />,
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it.each([
    [[], false, 'portraitBreathe', ''],
    [[], true, 'portraitBreathe', 'grayscale'],
    [[EStatusEffect.ATORDOADO], false, 'dizzyWobble', ''],
    [[EStatusEffect.PRESO], true, 'animate-none', 'brightness-45'],
    [[EStatusEffect.ENFEITICADO], false, 'lsdWarp', ''],
    [[EStatusEffect.DORMINDO], true, 'portraitBreathe', 'brightness-72'],
  ])('condições %j (morto=%s) → animação %s, filtro "%s"', (effects, isDead, animation, filter) => {
    renderWithProviders(
      <CardPortrait
        imageUrl="/a.png"
        name="Herói"
        isDead={isDead}
        statusEffects={effects}
      />,
    );

    const img = screen.getByRole('img', { name: 'Herói' });

    expect(img.className).toContain(animation);

    if (filter) expect(img.className).toContain(filter);
    else expect(img.className).not.toMatch(/grayscale|brightness/);
  });

  it('sangrando pisca o fundo', () => {
    const { container } = renderWithProviders(
      <CardPortrait
        imageUrl={null}
        name="X"
        isDead={false}
        statusEffects={[EStatusEffect.SANGRANDO]}
      />,
    );

    expect(rootElement(container)?.className).toContain('strobeThump');
  });
});

describe('CardConditionOverlays', () => {
  it('sem condições não renderiza nada', () => {
    const { container } = renderWithProviders(<CardConditionOverlays statusEffects={[]} />);

    expect(renderedNothing(container)).toBe(true);
  });

  it('cada condição tem sua camada de efeito', () => {
    const { container } = renderWithProviders(<CardConditionOverlays statusEffects={Object.values(EStatusEffect)} />);
    const html = container.innerHTML;

    expect(html).toContain('chain.png');
    expect(container.querySelectorAll('[class*="bloodDrip"]')).toHaveLength(3);
    expect(screen.getAllByText(/✦|✧/)).toHaveLength(3);
    expect(container.querySelectorAll('[class*="gasRise"]')).toHaveLength(4);
    expect(container.querySelector('[data-icon="mingcute:skull-line"]')).not.toBeNull();
    expect(screen.getAllByText(/^Zz/)).toHaveLength(3);
    expect(html).toContain('enchantSwirl');
  });
});

describe('StatusEffectBadge', () => {
  it('usa o ícone, a cor e o rótulo da condição, com o tamanho pedido', () => {
    renderWithProviders(
      <StatusEffectBadge
        effect={EStatusEffect.DORMINDO}
        size={30}
      />,
    );

    const badge = screen.getByTitle('Dormindo');

    expect(badge.style.width).toBe('30px');
    expect(badge.style.getPropertyValue('--cb-color')).toBe('#9088ab');
    expect(badge.querySelector('[data-icon="mingcute:moon-stars-line"]')).not.toBeNull();
  });

  it('tamanho padrão é 20px', () => {
    renderWithProviders(<StatusEffectBadge effect={EStatusEffect.PRESO} />);

    expect(screen.getByTitle('Preso').style.height).toBe('20px');
  });
});

describe('ManaCrystals', () => {
  function crystals(container: HTMLElement) {
    return Array.from(container.querySelectorAll<HTMLElement>('.group\\/crystal'));
  }

  function isFilled(crystal: HTMLElement) {
    return crystal.querySelectorAll('span')[2].className.includes('opacity-100');
  }

  it('sem mana máxima não renderiza nada', () => {
    const { container } = renderWithProviders(
      <ManaCrystals
        current={0}
        max={0}
      />,
    );

    expect(renderedNothing(container)).toBe(true);
  });

  it('mostra no máximo 8 cristais, os primeiros cheios', () => {
    const { container } = renderWithProviders(
      <ManaCrystals
        current={3}
        max={12}
        className="glow"
      />,
    );

    expect(crystals(container)).toHaveLength(8);
    expect(crystals(container).map(isFilled)).toEqual([true, true, true, false, false, false, false, false]);
    expect(rootElement(container)).toHaveClass('glow');
  });

  it('clicar num cristal cheio gasta até ele; num vazio, enche até ele', () => {
    const onPipClick = vi.fn();
    const { container } = renderWithProviders(
      <ManaCrystals
        current={2}
        max={4}
        onPipClick={onPipClick}
      />,
    );

    fireEvent.click(crystals(container)[1]);
    fireEvent.click(crystals(container)[3]);

    expect(onPipClick).toHaveBeenNthCalledWith(1, 1);
    expect(onPipClick).toHaveBeenNthCalledWith(2, 4);
  });

  it('anima estilhaço ao perder e remontagem ao ganhar, e limpa depois de 650ms', () => {
    vi.useFakeTimers();

    const { container, rerender } = renderWithProviders(
      <ManaCrystals
        current={3}
        max={4}
      />,
    );

    rerender(
      <ManaCrystals
        current={1}
        max={4}
      />,
    );

    expect(container.querySelectorAll('[class*="shardOut"]')).toHaveLength(10);
    expect(container.querySelectorAll('[class*="crystalShatterCore"]')).toHaveLength(2);

    act(() => vi.advanceTimersByTime(650));

    expect(container.querySelectorAll('[class*="shardOut"]')).toHaveLength(0);

    rerender(
      <ManaCrystals
        current={4}
        max={4}
      />,
    );

    expect(container.querySelectorAll('[class*="shardIn"]')).toHaveLength(15);
    expect(container.querySelectorAll('[class*="crystalReassembleCore"]')).toHaveLength(3);

    // Mesmo valor de novo: nenhuma transição nova.
    act(() => vi.advanceTimersByTime(650));
    rerender(
      <ManaCrystals
        current={4}
        max={4}
      />,
    );

    expect(container.querySelectorAll('[class*="shardIn"]')).toHaveLength(0);
  });
});

describe('DisplayCard', () => {
  it('mostra nome, tipo e moldura na cor da vida — e nenhum número de vida', () => {
    const { container } = renderWithProviders(<DisplayCard character={displayCharacter({ name: 'Goblin', type: 'Monstro', hp_color: '#d97f1d' })} />);
    const card = rootElement(container)!;

    expect(screen.getByText('Goblin')).toBeInTheDocument();
    expect(screen.getByText('Monstro')).toHaveClass('text-vg-maroon-light');
    expect(card.style.borderColor).toBe('rgb(217, 127, 29)');
    expect(card.style.boxShadow).toContain('#d97f1d55');
    expect(card.textContent).not.toMatch(/\d/);
  });

  it('mostra condições, cristais de mana e retrato "derrotado" em cinza', () => {
    const { container } = renderWithProviders(
      <DisplayCard
        character={displayCharacter({
          image_url: '/a.png',
          is_defeated: true,
          status_effects: [EStatusEffect.ENVENENADO],
          has_mana: true,
          mana_current: 1,
          mana_max: 3,
        })}
      />,
    );

    expect(screen.getByTitle('Envenenado')).toBeInTheDocument();
    expect(container.querySelectorAll('.group\\/crystal')).toHaveLength(3);
    expect(screen.getByRole('img').className).toContain('grayscale');
  });

  it.each([
    ['cast-dano', 'mingcute:sword-line'],
    ['cast-cura', 'mingcute:heart-line'],
    ['cast-vida-extra', 'bx:shield-plus'],
    ['cast-estado', 'mingcute:sparkles-line'],
  ] as const)('efeito %s mostra o ícone de lançamento', (type, icon) => {
    const { container } = renderWithProviders(
      <DisplayCard
        character={displayCharacter()}
        fx={{ type, token: 1 }}
      />,
    );

    expect(container.querySelector(`[data-icon="${icon}"]`)).not.toBeNull();
  });

  it('efeito de dano anima a carta e sobrepõe o flash', () => {
    const { container } = renderWithProviders(
      <DisplayCard
        character={displayCharacter()}
        fx={{ type: 'damage', token: 2 }}
      />,
    );

    expect(rootElement(container)?.className).toContain('fxDamage');
    expect(container.querySelector('[class*="fxFade"]')).not.toBeNull();
  });
});
