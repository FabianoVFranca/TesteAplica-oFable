import type { ActivityLevel, Profile, WeightGoal } from './types';

const KCAL_PER_KG_FAT = 7700;
const PROTEIN_G_PER_KG = 1.8;
const FAT_G_PER_KG = 0.7;

export const GOAL_LABELS: Record<WeightGoal, string> = {
  lose: 'Perder peso',
  maintain: 'Manter peso',
  gain: 'Ganhar peso',
};

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentário',
  light: 'Levemente ativo',
  moderate: 'Ativo',
  active: 'Muito ativo',
};

export interface DietGoals {
  age: number;
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  /** positivo = perdendo; negativo = ganhando */
  weeklyChangeKg: number;
  flooredToSafeMinimum: boolean;
  formula: 'katch-mcardle' | 'mifflin-st-jeor';
  leanMassKg: number | null;
  goal: WeightGoal;
  macroMode: 'gkg' | 'percent';
}

function ageFromBirthDate(birthDate: string): number {
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

/**
 * Metas de dieta a partir do perfil, do peso atual e (quando disponível)
 * do percentual de gordura corporal.
 *
 * Com %BF conhecido usa Katch-McArdle (BMR = 370 + 21.6 × massa magra):
 * duas pessoas de 100 kg com 10% e 30% de gordura têm gastos diferentes,
 * porque é a massa magra que consome mais energia. Sem %BF, cai no
 * Mifflin-St Jeor (peso total, altura e idade).
 */
export function calcDietGoals(
  profile: Profile,
  currentWeightKg: number | undefined,
  bodyFatPercent?: number,
): DietGoals | null {
  const weight = currentWeightKg ?? profile.weightKg;
  if (
    !weight ||
    weight <= 0 ||
    !profile.heightCm ||
    !profile.birthDate ||
    !profile.activityLevel
  ) {
    return null;
  }

  const age = ageFromBirthDate(profile.birthDate);

  const hasBf =
    bodyFatPercent !== undefined && bodyFatPercent > 2 && bodyFatPercent < 60;
  let bmr: number;
  let formula: DietGoals['formula'];
  let leanMassKg: number | null = null;
  if (hasBf) {
    leanMassKg = Math.round(weight * (1 - bodyFatPercent / 100) * 10) / 10;
    bmr = 370 + 21.6 * leanMassKg;
    formula = 'katch-mcardle';
  } else {
    const base = 10 * weight + 6.25 * profile.heightCm - 5 * age;
    bmr = profile.sex === 'male' ? base + 5 : base - 161;
    formula = 'mifflin-st-jeor';
  }
  const tdee = bmr * ACTIVITY_FACTORS[profile.activityLevel];

  // Calorias alvo conforme o objetivo (perder / manter / ganhar)
  const goal: WeightGoal = profile.goal ?? 'lose';
  let rawTarget: number;
  if (goal === 'lose') {
    rawTarget = tdee * (1 - (profile.deficitPercent ?? 25) / 100);
  } else if (goal === 'gain') {
    rawTarget = tdee * (1 + (profile.surplusPercent ?? 10) / 100);
  } else {
    rawTarget = tdee;
  }
  const floor = profile.sex === 'male' ? 1500 : 1200;
  const flooredToSafeMinimum = rawTarget < floor;
  const targetCalories = Math.max(rawTarget, floor);

  // Macros: por % das calorias (se configurado e somando ~100) ou por g/kg
  const pct = profile.macroPercents;
  const pctValid =
    !!pct &&
    pct.proteinPct > 0 &&
    pct.carbsPct >= 0 &&
    pct.fatPct > 0 &&
    Math.abs(pct.proteinPct + pct.carbsPct + pct.fatPct - 100) <= 1;

  let proteinG: number;
  let fatG: number;
  let carbsG: number;
  if (pctValid) {
    proteinG = Math.round((targetCalories * pct.proteinPct) / 100 / 4);
    carbsG = Math.round((targetCalories * pct.carbsPct) / 100 / 4);
    fatG = Math.round((targetCalories * pct.fatPct) / 100 / 9);
  } else {
    proteinG = Math.round(PROTEIN_G_PER_KG * weight);
    fatG = Math.round(FAT_G_PER_KG * weight);
    carbsG = Math.max(
      0,
      Math.round((targetCalories - proteinG * 4 - fatG * 9) / 4),
    );
  }

  const dailyDelta = tdee - targetCalories;
  const weeklyChangeKg = (dailyDelta * 7) / KCAL_PER_KG_FAT;

  return {
    age,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: Math.round(targetCalories),
    proteinG,
    fatG,
    carbsG,
    weeklyChangeKg: Math.round(weeklyChangeKg * 100) / 100,
    flooredToSafeMinimum,
    formula,
    leanMassKg,
    goal,
    macroMode: pctValid ? 'percent' : 'gkg',
  };
}

/**
 * %BF estimado para um peso projetado, assumindo que a massa magra atual
 * é preservada (objetivo de treino + proteína alta em déficit).
 */
export function projectedBodyFat(
  leanMassKg: number,
  projectedWeightKg: number,
): number | undefined {
  if (projectedWeightKg <= leanMassKg) return undefined;
  return ((projectedWeightKg - leanMassKg) / projectedWeightKg) * 100;
}

