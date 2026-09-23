import { Button, createTheme, NativeSelect, NumberInput, Switch, Textarea, TextInput } from '@mantine/core';
import { colorVariations } from '@/shared/constants/colors';
import { cn } from './cn';
import { VG_GOLD, VG_MAROON_LIGHT } from './vilgard-colors';

const FIELD_CLASSNAMES = {
  input: 'bg-[rgba(0,0,0,.3)]! border! border-vg-border! rounded-[3px]! text-vg-text! px-2.5! py-2! font-body! text-sm! placeholder:text-vg-text-faint! focus:outline-none! focus:border-vg-gold-dim!',
};

const SWITCH_CLASSNAMES = {
  input: 'peer',
  track: '[--vg-switch-thumb-bg:--theme(--color-vg-text-faint)] peer-checked:[--vg-switch-thumb-bg:--theme(--color-vg-gold-light)] border! bg-[rgba(0,0,0,.4)]! border-vg-border! peer-checked:border-vg-gold! rounded-lg! transition-colors! duration-200! ease-in-out!',
  thumb: 'bg-(--vg-switch-thumb-bg)! border-none! shadow-none! transition-all! duration-200! ease-in-out!',
};

const BUTTON_TYPOGRAPHY_CLASS = 'font-display! tracking-[.06em]! rounded-[3px]! cursor-pointer! transition-all! duration-200! ease-in-out!';

type VilgardButtonVariant = 'primary' | 'ghost' | 'danger';

const VILGARD_BUTTON_BORDER_CLASS = 'h-auto! overflow-visible! border! bg-transparent! disabled:opacity-50! disabled:cursor-not-allowed! data-disabled:opacity-50! data-disabled:cursor-not-allowed!';

const VILGARD_BUTTON_VARIANT_CLASS: Record<VilgardButtonVariant, string> = {
  primary: 'border-vg-gold! text-vg-gold-light! bg-linear-to-b! from-[rgba(201,162,39,.16)]! to-[rgba(201,162,39,.05)]! hover:from-[rgba(201,162,39,.28)]! hover:to-[rgba(201,162,39,.1)]! hover:shadow-[0_0_18px_rgba(201,162,39,.22)]!',
  ghost: 'border-vg-border! text-vg-text-dim! hover:border-vg-gold-dim! hover:text-vg-gold-light!',
  danger: 'border-vg-maroon-light! text-vg-maroon-light! hover:bg-[rgba(168,63,74,.15)]!',
};

const VILGARD_BUTTON_SIZE_CLASS: Record<'sm' | 'lg', string> = {
  sm: 'text-[12.5px]! px-4! py-2.25!',
  lg: 'text-[14px]! px-7.5! py-3.5!',
};

export const mantineTheme = createTheme({
  fontFamily: 'var(--font-body), serif',
  colors: {
    primary: Object.values(colorVariations(VG_GOLD)) as any,
    danger: Object.values(colorVariations(VG_MAROON_LIGHT)) as any,
  },
  primaryColor: 'primary',
  components: {
    Button: Button.extend({
      defaultProps: { variant: 'ghost' },
      classNames: (_theme, props) => {
        const vilgardVariantClass = VILGARD_BUTTON_VARIANT_CLASS[props.variant as VilgardButtonVariant];
        const sizeClass = VILGARD_BUTTON_SIZE_CLASS[props.size as 'sm' | 'lg'] ?? VILGARD_BUTTON_SIZE_CLASS.sm;

        return {
          root: cn(BUTTON_TYPOGRAPHY_CLASS, vilgardVariantClass && cn(VILGARD_BUTTON_BORDER_CLASS, sizeClass, vilgardVariantClass)),
        };
      },
    }),
    TextInput: TextInput.extend({
      defaultProps: { variant: 'unstyled' },
      classNames: FIELD_CLASSNAMES,
    }),
    Textarea: Textarea.extend({
      defaultProps: { variant: 'unstyled' },
      classNames: FIELD_CLASSNAMES,
    }),
    NumberInput: NumberInput.extend({
      defaultProps: { variant: 'unstyled', hideControls: true },
      classNames: FIELD_CLASSNAMES,
    }),
    NativeSelect: NativeSelect.extend({
      defaultProps: { variant: 'unstyled' },
      classNames: FIELD_CLASSNAMES,
    }),
    Switch: Switch.extend({
      defaultProps: { withThumbIndicator: false },
      classNames: SWITCH_CLASSNAMES,
      styles: {
        root: {
          '--switch-height': '16px',
          '--switch-width': '30px',
          '--switch-thumb-size': '12px',
        },
      },
    }),
  },
});
