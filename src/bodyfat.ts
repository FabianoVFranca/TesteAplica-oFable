import type { Sex } from './types';

export interface BodyFatInput {
  sex: Sex;
  heightCm: number;
  neckCm: number;
  waistCm: number;
  hipCm?: number;
}

/**
 * Percentual de gordura corporal pela formula da US Navy.
 * Medidas em centimetros, log na base 10.
 */
export function calcBodyFat({
  sex,
  heightCm,
  neckCm,
  waistCm,
  hipCm,
}: BodyFatInput): number | null {
  if (heightCm <= 0 || neckCm <= 0 || waistCm <= 0) return null;

  let result: number;
  if (sex === 'male') {
    const diff = waistCm - neckCm;
    if (diff <= 0) return null;
    result =
      495 /
        (1.0324 -
          0.19077 * Math.log10(diff) +
          0.15456 * Math.log10(heightCm)) -
      450;
  } else {
    if (!hipCm || hipCm <= 0) return null;
    const sum = waistCm + hipCm - neckCm;
    if (sum <= 0) return null;
    result =
      495 /
        (1.29579 -
          0.35004 * Math.log10(sum) +
          0.221 * Math.log10(heightCm)) -
      450;
  }

  if (!Number.isFinite(result)) return null;
  return Math.round(result * 10) / 10;
}
