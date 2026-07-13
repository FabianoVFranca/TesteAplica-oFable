import type { CustomFood, FoodPer100, FoodSource } from './types';
import { TACO_FOODS } from './tacoFoods';

export interface FoodResult {
  name: string;
  source: FoodSource;
  per100: FoodPer100;
  detail?: string; // categoria (TACO) ou "meu alimento"
  baseUnit?: 'g' | 'ml'; // base do per100 (default g)
  portionGrams?: number; // habilita a unidade "porção"
  customId?: string; // id do CustomFood (para excluir)
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Busca nos alimentos criados pelo usuário. */
export function searchCustomFoods(
  customFoods: CustomFood[],
  query: string,
): FoodResult[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const terms = q.split(/\s+/);
  return customFoods
    .filter((f) => {
      const n = normalize(f.name);
      return terms.every((t) => n.includes(t));
    })
    .map((f) => ({
      name: f.name,
      source: 'custom' as const,
      detail: 'meu alimento',
      per100: f.per100,
      baseUnit: f.unit,
      portionGrams: f.portionGrams,
      customId: f.id,
    }));
}

/** Busca local na tabela TACO (alimentos brasileiros, por 100 g). */
export function searchTaco(query: string, limit = 30): FoodResult[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const terms = q.split(/\s+/);
  return TACO_FOODS.filter((f) => {
    const n = normalize(f.n);
    return terms.every((t) => n.includes(t));
  })
    .slice(0, limit)
    .map((f) => ({
      name: f.n,
      source: 'taco' as const,
      detail: f.c,
      per100: { kcal: f.kcal, proteinG: f.p, carbsG: f.ca, fatG: f.g },
    }));
}

export function scaleEntry(per100: FoodPer100, grams: number): FoodPer100 {
  const f = grams / 100;
  return {
    kcal: Math.round(per100.kcal * f),
    proteinG: Math.round(per100.proteinG * f * 10) / 10,
    carbsG: Math.round(per100.carbsG * f * 10) / 10,
    fatG: Math.round(per100.fatG * f * 10) / 10,
  };
}
