import type { ActivityLevel, Profile, Sex } from './types';

const KCAL_PER_KG_FAT = 7700;
const PROTEIN_G_PER_KG = 1.8;
const FAT_G_PER_KG = 0.7;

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
  weeklyLossKg: number;
  flooredToSafeMinimum: boolean;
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
 * Metas de dieta a partir do perfil e do peso atual.
 * BMR por Mifflin-St Jeor; déficit calórico com piso de segurança.
 */
export function calcDietGoals(
  profile: Profile,
  currentWeightKg: number | undefined,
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
  const base = 10 * weight + 6.25 * profile.heightCm - 5 * age;
  const bmr = profile.sex === 'male' ? base + 5 : base - 161;
  const tdee = bmr * ACTIVITY_FACTORS[profile.activityLevel];

  const deficit = (profile.deficitPercent ?? 25) / 100;
  const rawTarget = tdee * (1 - deficit);
  const floor = profile.sex === 'male' ? 1500 : 1200;
  const flooredToSafeMinimum = rawTarget < floor;
  const targetCalories = Math.max(rawTarget, floor);

  const proteinG = Math.round(PROTEIN_G_PER_KG * weight);
  const fatG = Math.round(FAT_G_PER_KG * weight);
  const carbsG = Math.max(
    0,
    Math.round((targetCalories - proteinG * 4 - fatG * 9) / 4),
  );

  const dailyDeficit = tdee - targetCalories;
  const weeklyLossKg = (dailyDeficit * 7) / KCAL_PER_KG_FAT;

  return {
    age,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: Math.round(targetCalories),
    proteinG,
    fatG,
    carbsG,
    weeklyLossKg: Math.round(weeklyLossKg * 100) / 100,
    flooredToSafeMinimum,
  };
}

export interface MacroSplit {
  proteinG: number;
  fatG: number;
  carbsG: number;
  proteinKcal: number;
  fatKcal: number;
  carbsKcal: number;
}

/**
 * Macros para um total de calorias que o usuário escolhe consumir.
 * Proteína e gordura escalam com o peso; o carboidrato preenche o resto.
 */
export function macrosForCalories(
  weightKg: number,
  calories: number,
): MacroSplit {
  const proteinG = Math.round(PROTEIN_G_PER_KG * weightKg);
  const fatG = Math.round(FAT_G_PER_KG * weightKg);
  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  const carbsG = Math.max(0, Math.round((calories - proteinKcal - fatKcal) / 4));
  return {
    proteinG,
    fatG,
    carbsG,
    proteinKcal,
    fatKcal,
    carbsKcal: carbsG * 4,
  };
}

export interface MonthlyLossTarget {
  dailyDeficit: number;
  target: number;
  belowFloor: boolean;
  floor: number;
}

/**
 * Calorias diárias para perder X kg de gordura por mês (30 dias),
 * respeitando o piso de segurança.
 */
export function caloriesForMonthlyFatLoss(
  tdee: number,
  kgPerMonth: number,
  sex: Sex,
): MonthlyLossTarget {
  const dailyDeficit = (kgPerMonth * KCAL_PER_KG_FAT) / 30;
  const raw = tdee - dailyDeficit;
  const floor = sex === 'male' ? 1500 : 1200;
  return {
    dailyDeficit: Math.round(dailyDeficit),
    target: Math.round(Math.max(raw, floor)),
    belowFloor: raw < floor,
    floor,
  };
}
