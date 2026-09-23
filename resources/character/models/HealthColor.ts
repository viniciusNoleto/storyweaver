import Color from 'color';
import { GREEN, RED, YELLOW } from '@/shared/constants/colors';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function lerpChannel(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function lerpColor(from: string, to: string, t: number): [number, number, number] {
  const [r1, g1, b1] = Color(from).rgb().array();
  const [r2, g2, b2] = Color(to).rgb().array();

  return [lerpChannel(r1, r2, t), lerpChannel(g1, g2, t), lerpChannel(b1, b2, t)];
}

export function healthPercent(hpCurrent: number, hpMax: number, extraHp = 0): number {
  const effectiveMax = hpMax + extraHp;

  if (effectiveMax <= 0) return 0;

  return clamp(((hpCurrent + extraHp) / effectiveMax) * 100, 0, 100);
}

export function healthColor(hpCurrent: number, hpMax: number, extraHp = 0): string {
  const percent = healthPercent(hpCurrent, hpMax, extraHp);

  const [r, g, b] = percent <= 50
    ? lerpColor(RED, YELLOW, percent / 50)
    : lerpColor(YELLOW, GREEN, (percent - 50) / 50);

  return Color.rgb(r, g, b).hex().toLowerCase();
}
