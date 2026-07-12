import type { ExerciseTemplate, WorkoutTemplate } from './types';
import { uid } from './storage';

function s(
  name: string,
  sets: number,
  reps: number,
  restSeconds: number,
  weight?: number,
): ExerciseTemplate {
  return { id: uid(), name, type: 'strength', sets, reps, restSeconds, weight };
}

function c(name: string, durationMin: number, distanceKm?: number): ExerciseTemplate {
  return {
    id: uid(),
    name,
    type: 'cardio',
    sets: 0,
    reps: 0,
    restSeconds: 0,
    durationMin,
    distanceKm,
  };
}

/**
 * Plano do TREINO.md em cards. Cardio fica em cards separados da musculação.
 * Chame no momento do uso para gerar ids novos a cada carregamento.
 */
export function buildStarterWorkouts(): WorkoutTemplate[] {
  const now = new Date().toISOString();
  const make = (name: string, exercises: ExerciseTemplate[]): WorkoutTemplate => ({
    id: uid(),
    name,
    exercises,
    createdAt: now,
    updatedAt: now,
  });

  return [
    make('Upper A (Força)', [
      s('Supino reto (barra)', 4, 8, 120),
      s('Remada curvada (barra)', 4, 8, 120),
      s('Desenvolvimento militar (halteres)', 3, 10, 90),
      s('Puxada alta / barra fixa', 3, 10, 90),
      s('Elevação lateral', 3, 15, 60),
      s('Tríceps na polia', 3, 12, 60),
      s('Rosca direta', 3, 12, 60),
    ]),
    make('Lower A (Força)', [
      s('Agachamento livre', 4, 8, 120),
      s('Levantamento terra romeno (RDL)', 3, 10, 120),
      s('Leg press', 3, 12, 90),
      s('Cadeira flexora', 3, 12, 60),
      s('Panturrilha em pé', 4, 15, 45),
      s('Prancha (45s)', 3, 1, 45),
    ]),
    make('Upper B (Volume)', [
      s('Supino inclinado (halteres)', 4, 10, 90),
      s('Remada baixa (cabo)', 4, 10, 90),
      s('Desenvolvimento Arnold', 3, 12, 90),
      s('Crucifixo (máquina/halteres)', 3, 12, 60),
      s('Face pull', 3, 18, 60),
      s('Rosca martelo', 3, 12, 60),
      s('Tríceps testa', 3, 12, 60),
    ]),
    make('Lower B (Volume)', [
      s('Levantamento terra (ou búlgaro)', 3, 8, 120),
      s('Hip thrust', 4, 12, 90),
      s('Afundo caminhando (halteres)', 3, 10, 90),
      s('Cadeira extensora', 3, 15, 60),
      s('Panturrilha sentado', 4, 18, 45),
    ]),
    make('Cardio Zona 2', [c('Esteira inclinada / bike (Zona 2)', 20)]),
    make('Cardio Intervalado', [c('Cardio intervalado (1 min forte / 2 min leve)', 25)]),
  ];
}
