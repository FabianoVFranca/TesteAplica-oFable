import {
  GoogleAIBackend,
  Schema,
  getAI,
  getGenerativeModel,
  type GenerativeModel,
} from 'firebase/ai';
import { app } from './firebase';
import type { ExerciseTemplate, WorkoutTemplate } from './types';
import { uid } from './storage';
import { matchCatalogByName, musclesOf } from './exerciseCatalog';

// Gemini via Firebase AI Logic: roda pela infraestrutura do Firebase,
// sem expor chave de API no site. Requer ativar "AI Logic" no console.

const responseSchema = Schema.array({
  items: Schema.object({
    properties: {
      name: Schema.string(),
      exercises: Schema.array({
        items: Schema.object({
          properties: {
            name: Schema.string(),
            type: Schema.enumString({ enum: ['strength', 'cardio'] }),
            sets: Schema.number(),
            reps: Schema.number(),
            restSeconds: Schema.number(),
            weight: Schema.number(),
            durationMin: Schema.number(),
            distanceKm: Schema.number(),
          },
          optionalProperties: ['weight', 'durationMin', 'distanceKm'],
        }),
      }),
    },
  }),
});

const SYSTEM_INSTRUCTION = `Você converte planos de treino escritos em texto livre (português) em JSON estruturado.

Regras:
- Cada dia/bloco de treino do texto vira um card com "name" curto e descritivo.
- Exercícios de cardio (corrida, esteira, bike, HIIT, caminhada, elíptico, remo, natação, pular corda) DEVEM ficar em cards separados da musculação, com "type": "cardio" e "durationMin" (minutos). Se o cardio aparece dentro de um dia de musculação, extraia-o para um card próprio (ex: "Cardio Zona 2").
- Musculação: "type": "strength" com sets, reps e restSeconds. Faixas viram o valor MENOR (ex: "8-12 reps" -> 8; "3-4 séries" -> 3). Descanso em segundos ("2 min" -> 120). Se algo não for informado use: sets 3, reps 10, restSeconds 90.
- Exercícios isométricos por tempo (prancha etc.): use sets do texto e reps 1.
- Mantenha os nomes dos exercícios em português, como escritos (corrigindo abreviações óbvias).
- "weight" (kg) apenas se o texto indicar carga.
- Ignore textos que não sejam treino (dicas, avisos, dieta).`;

let model: GenerativeModel | null = null;

function getModel(): GenerativeModel {
  if (!model) {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    model = getGenerativeModel(ai, {
      model: 'gemini-2.5-flash',
      systemInstruction: SYSTEM_INSTRUCTION,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema,
      },
    });
  }
  return model;
}

// ===== Dieta por IA =====

const DIET_SYSTEM_INSTRUCTION = `Você é um nutricionista que monta cardápios diários em JSON.

Regras:
- Monte um cardápio de 1 dia com alimentos comuns no Brasil, batendo (com tolerância de ~5%) as calorias e macros alvo informados.
- Cada refeição tem "name" (ex: "Café da manhã") e "items" com alimentos: "food" (nome em português), "grams" (quantidade em gramas), e os totais daquela porção: "kcal", "proteinG", "carbsG", "fatG".
- Use quantidades realistas e fáceis de pesar (múltiplos de 5-10 g quando possível).
- Respeite as restrições e preferências do usuário quando informadas.
- Alimentos como ovos: converta para gramas (1 ovo ≈ 50 g) mas mantenha no nome a referência (ex: "Ovos (3 unidades)").`;

const dietSchema = Schema.array({
  items: Schema.object({
    properties: {
      name: Schema.string(),
      items: Schema.array({
        items: Schema.object({
          properties: {
            food: Schema.string(),
            grams: Schema.number(),
            kcal: Schema.number(),
            proteinG: Schema.number(),
            carbsG: Schema.number(),
            fatG: Schema.number(),
          },
        }),
      }),
    },
  }),
});

let dietModel: GenerativeModel | null = null;

function getDietModel(): GenerativeModel {
  if (!dietModel) {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    dietModel = getGenerativeModel(ai, {
      model: 'gemini-2.5-flash',
      systemInstruction: DIET_SYSTEM_INSTRUCTION,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: dietSchema,
      },
    });
  }
  return dietModel;
}

export interface AiDietItem {
  food: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface AiDietMeal {
  name: string;
  items: AiDietItem[];
}

export async function generateDietWithAI(
  targets: { kcal: number; proteinG: number; carbsG: number; fatG: number },
  preferences: string,
): Promise<AiDietMeal[]> {
  const prompt = `Monte um cardápio de 1 dia com estas metas:
- Calorias: ${targets.kcal} kcal
- Proteína: ${targets.proteinG} g
- Carboidrato: ${targets.carbsG} g
- Gordura: ${targets.fatG} g

Preferências/restrições do usuário: ${preferences.trim() || 'nenhuma'}`;

  const personalKey = getSavedGeminiKey();
  let raw: string;
  if (personalKey) {
    raw = await generateWithPersonalKey(prompt, personalKey, DIET_SYSTEM_INSTRUCTION);
  } else {
    try {
      const result = await getDietModel().generateContent(prompt);
      raw = result.response.text();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/not.?enabled|permission|403|api.?not|fetch/i.test(msg)) {
        throw new AiNotConfiguredError(
          'A IA ainda não está configurada. Opção 1 (recomendada): salve uma chave gratuita do Google AI Studio (aistudio.google.com/apikey) no cartão de IA da página Treino. Opção 2: ative "AI Logic" no console do Firebase.',
        );
      }
      throw new Error(`Falha ao consultar a IA: ${msg}`);
    }
  }

  let meals: AiDietMeal[];
  try {
    meals = JSON.parse(raw) as AiDietMeal[];
  } catch {
    throw new Error('A IA retornou um formato inesperado. Tente novamente.');
  }
  const valid = meals.filter(
    (m) => m.name && Array.isArray(m.items) && m.items.length > 0,
  );
  if (valid.length === 0) {
    throw new Error('A IA não conseguiu montar o cardápio. Tente novamente.');
  }
  return valid;
}

// ===== Chave pessoal do Google AI Studio (grátis) =====
// Fica salva apenas neste navegador (localStorage), nunca vai para o código.

const GEMINI_KEY_STORAGE = 'gemini-api-key';

export function getSavedGeminiKey(): string | null {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE);
  } catch {
    return null;
  }
}

export function saveGeminiKey(key: string): void {
  try {
    if (key.trim()) localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    /* ignore */
  }
}

// Modelos Flash gratuitos, em ordem de preferência. Se um for aposentado
// (404), tentamos o próximo automaticamente.
const MODEL_CANDIDATES = [
  'gemini-flash-latest',
  'gemini-2.5-flash',
  'gemini-3-flash',
];

async function generateWithPersonalKey(
  prompt: string,
  key: string,
  systemInstruction: string = SYSTEM_INSTRUCTION,
): Promise<string> {
  let lastError = '';
  for (const modelName of MODEL_CANDIDATES) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { response_mime_type: 'application/json' },
        }),
      },
    );

    if (!res.ok) {
      let detail = '';
      try {
        const err = (await res.json()) as { error?: { message?: string } };
        detail = err.error?.message ?? '';
      } catch {
        /* corpo não-JSON */
      }
      lastError = `HTTP ${res.status}${detail ? `: ${detail}` : ''}`;

      if (res.status === 404) continue; // modelo aposentado: tenta o próximo
      if (res.status === 400 || res.status === 403) {
        throw new Error(
          `Chave do Google AI Studio inválida ou sem permissão (${lastError}). Gere uma nova em aistudio.google.com/apikey e salve de novo.`,
        );
      }
      if (res.status === 429) {
        throw new Error(
          'Limite gratuito do Gemini atingido por agora. Aguarde um minuto e tente de novo.',
        );
      }
      throw new Error(`Falha na API do Gemini (${lastError}).`);
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('A IA não retornou conteúdo. Tente novamente.');
    // Remove cercas de código caso o modelo as inclua
    return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }
  throw new Error(
    `Nenhum modelo Gemini disponível para esta chave (${lastError}).`,
  );
}

interface AiExercise {
  name: string;
  type: 'strength' | 'cardio';
  sets: number;
  reps: number;
  restSeconds: number;
  weight?: number;
  durationMin?: number;
  distanceKm?: number;
}

interface AiWorkout {
  name: string;
  exercises: AiExercise[];
}

function toTemplate(w: AiWorkout, now: string): WorkoutTemplate | null {
  const exercises = (w.exercises ?? [])
    .filter((e) => e.name && e.name.trim().length > 0)
    .map((e): ExerciseTemplate => {
      const cat = matchCatalogByName(e.name);
      const isCardio = e.type === 'cardio';
      return {
        id: uid(),
        name: e.name.trim(),
        type: isCardio ? 'cardio' : 'strength',
        muscles: cat ? musclesOf(cat) : undefined,
        sets: isCardio ? 0 : Math.max(1, Math.round(e.sets || 3)),
        reps: isCardio ? 0 : Math.max(1, Math.round(e.reps || 10)),
        restSeconds: isCardio ? 0 : Math.max(0, Math.round(e.restSeconds ?? 90)),
        weight: !isCardio && e.weight && e.weight > 0 ? e.weight : undefined,
        durationMin:
          isCardio && e.durationMin && e.durationMin > 0
            ? Math.round(e.durationMin)
            : isCardio
              ? 20
              : undefined,
        distanceKm:
          isCardio && e.distanceKm && e.distanceKm > 0 ? e.distanceKm : undefined,
      };
    });
  if (!w.name || exercises.length === 0) return null;
  return {
    id: uid(),
    name: w.name.trim(),
    exercises,
    createdAt: now,
    updatedAt: now,
  };
}

/** Erro que indica que vale configurar a chave pessoal do AI Studio. */
export class AiNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiNotConfiguredError';
  }
}

export async function parseWorkoutPlanWithAI(
  planText: string,
): Promise<WorkoutTemplate[]> {
  const prompt = `Converta este plano de treino em cards:\n\n${planText}`;
  const personalKey = getSavedGeminiKey();

  let raw: string;
  if (personalKey) {
    // Gemini gratuito da conta do usuário (chave do Google AI Studio)
    raw = await generateWithPersonalKey(prompt, personalKey);
  } else {
    try {
      const result = await getModel().generateContent(prompt);
      raw = result.response.text();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/not.?enabled|permission|403|api.?not|fetch/i.test(msg)) {
        throw new AiNotConfiguredError(
          'A IA ainda não está configurada. Opção 1 (recomendada): cole abaixo uma chave gratuita do Google AI Studio (aistudio.google.com/apikey) — fica salva só neste aparelho. Opção 2: ative "AI Logic" no console do Firebase.',
        );
      }
      throw new Error(`Falha ao consultar a IA: ${msg}`);
    }
  }

  let parsed: AiWorkout[];
  try {
    parsed = JSON.parse(raw) as AiWorkout[];
  } catch {
    throw new Error('A IA retornou um formato inesperado. Tente novamente.');
  }

  const now = new Date().toISOString();
  const templates = parsed
    .map((w) => toTemplate(w, now))
    .filter((t): t is WorkoutTemplate => t !== null);

  if (templates.length === 0) {
    throw new Error(
      'Não consegui identificar treinos no texto. Cole o plano com os exercícios, séries e repetições.',
    );
  }
  return templates;
}
