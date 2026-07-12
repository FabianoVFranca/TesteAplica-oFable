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

export async function parseWorkoutPlanWithAI(
  planText: string,
): Promise<WorkoutTemplate[]> {
  let raw: string;
  try {
    const result = await getModel().generateContent(
      `Converta este plano de treino em cards:\n\n${planText}`,
    );
    raw = result.response.text();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/not.?enabled|permission|403|api.?not|fetch/i.test(msg)) {
      throw new Error(
        'O serviço de IA não está ativado no Firebase. No console do Firebase, abra "AI Logic" e ative com a opção "Gemini Developer API" (grátis). Depois tente de novo.',
      );
    }
    throw new Error(`Falha ao consultar a IA: ${msg}`);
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
