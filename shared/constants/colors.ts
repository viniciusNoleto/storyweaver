import Color from 'color';

export const RED = '#C0392B';
export const YELLOW = '#F1C40F';
export const GREEN = '#27AE60';

export const MANA_BLUE = '#2E86C1';
export const MANA_BLUE_LIGHT = '#6FB7E8'; // glow / hover / estado "cheio brilhante"

export const PRIMARY_COLOR = '#C9A84C'; // dourado (gold)
export const PRIMARY_LIGHT = '#E8C96A'; // dourado claro (gold-light) — glow, hover, texto de destaque
export const SECONDARY_COLOR = '#8B1A1A'; // vinho (blood) — perigo, ênfase forte
export const TERTIARY_COLOR = '#4A1A6B'; // arcano (arcane) — acento místico raro
export const ACCENT_COLOR = '#3D2B1A';

export const DARK_BG = '#0D0A06';
export const BOARD_BG = '#1C140D';
export const PANEL_BG = '#241A12';

export const PARCHMENT = '#E8D5A3';

export const PARCHMENT_BG = '#E8D9B8';
export const INK_TEXT = '#2A1D12';

export const PRIMARY_COLOR_PALETTE = colorVariations(PRIMARY_COLOR);
export const SECONDARY_COLOR_PALETTE = colorVariations(SECONDARY_COLOR);
export const TERTIARY_COLOR_PALETTE = colorVariations(TERTIARY_COLOR);
export const ACCENT_COLOR_PALETTE = colorVariations(ACCENT_COLOR);

function lighten(hex: string, amount: number): string {
  return Color(hex).lighten(amount).hex();
}

function darken(hex: string, amount: number): string {
  return Color(hex).darken(amount).hex();
}

export function colorVariations(color: string) {
  return {
    50: lighten(color, 0.5),
    100: lighten(color, 0.4),
    200: lighten(color, 0.3),
    300: lighten(color, 0.2),
    400: lighten(color, 0.1),
    500: color,
    600: darken(color, 0.1),
    700: darken(color, 0.2),
    800: darken(color, 0.3),
    900: darken(color, 0.4),
    950: darken(color, 0.5),
  };
}
