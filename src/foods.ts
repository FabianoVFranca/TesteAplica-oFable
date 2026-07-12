import type { CustomFood, FoodPer100, FoodSource } from './types';
import { TACO_FOODS } from './tacoFoods';

export interface FoodResult {
  name: string;
  source: FoodSource;
  per100: FoodPer100;
  detail?: string; // categoria (TACO), marca (OFF) ou "meu alimento"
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

interface OffProduct {
  product_name?: string;
  brands?: string;
  nutriments?: Record<string, number | string>;
}

function offToResult(p: OffProduct): FoodResult | null {
  const n = p.nutriments ?? {};
  const kcal = Number(n['energy-kcal_100g'] ?? NaN);
  if (!p.product_name || !Number.isFinite(kcal)) return null;
  return {
    name: p.product_name,
    source: 'off',
    detail: p.brands || 'produto embalado',
    per100: {
      kcal: Math.round(kcal),
      proteinG: Math.round(Number(n['proteins_100g'] ?? 0) * 10) / 10,
      carbsG: Math.round(Number(n['carbohydrates_100g'] ?? 0) * 10) / 10,
      fatG: Math.round(Number(n['fat_100g'] ?? 0) * 10) / 10,
    },
  };
}

// Sem headers customizados: eles disparam preflight (OPTIONS) no navegador,
// que o servidor do OFF nem sempre responde. Requisição "simples" evita isso.

export class OffUnavailableError extends Error {
  constructor() {
    super(
      'A busca por nome do Open Food Facts está fora do ar no momento (é um serviço gratuito e instável). A busca por código de barras costuma continuar funcionando — ou tente de novo mais tarde.',
    );
    this.name = 'OffUnavailableError';
  }
}

/**
 * Busca produtos embalados no Open Food Facts.
 * Se a consulta for um código de barras (só dígitos, 8+), busca direto.
 * Atenção: NÃO chamar a cada tecla (limite ~15 req/min por IP).
 */
export async function searchOpenFoodFacts(query: string): Promise<FoodResult[]> {
  const q = query.trim();
  if (!q) return [];

  const isBarcode = /^\d{8,14}$/.test(q);
  if (isBarcode) {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${q}.json?fields=product_name,brands,nutriments`,
    );
    if (!res.ok) throw new OffUnavailableError();
    const json = (await res.json()) as { status: number; product?: OffProduct };
    if (json.status !== 1 || !json.product) return [];
    const r = offToResult(json.product);
    return r ? [r] : [];
  }

  // 1ª tentativa: busca legada (search.pl)
  try {
    const params = new URLSearchParams({
      search_terms: q,
      search_simple: '1',
      action: 'process',
      json: '1',
      page_size: '15',
      fields: 'product_name,brands,nutriments',
      tagtype_0: 'countries',
      tag_contains_0: 'contains',
      tag_0: 'brazil',
    });
    const res = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?${params}`,
    );
    if (res.ok) {
      const json = (await res.json()) as { products?: OffProduct[] };
      return (json.products ?? [])
        .map(offToResult)
        .filter((r): r is FoodResult => r !== null);
    }
  } catch {
    /* tenta o próximo endpoint */
  }

  // 2ª tentativa: Search-a-licious (busca nova do OFF)
  try {
    const res = await fetch(
      `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=15`,
    );
    if (res.ok) {
      const json = (await res.json()) as { hits?: OffProduct[] };
      return (json.hits ?? [])
        .map(offToResult)
        .filter((r): r is FoodResult => r !== null);
    }
  } catch {
    /* ambos falharam */
  }

  throw new OffUnavailableError();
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
