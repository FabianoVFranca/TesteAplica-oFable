import type { ExerciseTemplate, WorkoutTemplate } from './types';
import { uid } from './storage';
import { matchCatalogByName, musclesOf } from './exerciseCatalog';

function s(
  name: string,
  sets: number,
  reps: number,
  restSeconds: number,
  weight?: number,
): ExerciseTemplate {
  const cat = matchCatalogByName(name);
  return {
    id: uid(),
    name,
    type: 'strength',
    muscles: cat ? musclesOf(cat) : undefined,
    sets,
    reps,
    restSeconds,
    weight,
  };
}

function c(name: string, durationMin: number, distanceKm?: number): ExerciseTemplate {
  const cat = matchCatalogByName(name);
  return {
    id: uid(),
    name,
    type: 'cardio',
    muscles: cat ? musclesOf(cat) : undefined,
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
      s('Desenvolvimento militar (barra)', 3, 10, 90),
      s('Puxada alta (pegada aberta)', 3, 10, 90),
      s('Elevação lateral', 3, 15, 60),
      s('Tríceps na polia (barra)', 3, 12, 60),
      s('Rosca direta (barra)', 3, 12, 60),
    ]),
    make('Lower A (Força)', [
      s('Agachamento livre (barra)', 4, 8, 120),
      s('Levantamento terra romeno (RDL)', 3, 10, 120),
      s('Leg press', 3, 12, 90),
      s('Cadeira flexora', 3, 12, 60),
      s('Panturrilha em pé', 4, 15, 45),
      s('Prancha', 3, 1, 45),
    ]),
    make('Upper B (Volume)', [
      s('Supino inclinado (halteres)', 4, 10, 90),
      s('Remada baixa (cabo/triângulo)', 4, 10, 90),
      s('Desenvolvimento Arnold', 3, 12, 90),
      s('Crucifixo máquina (peck deck)', 3, 12, 60),
      s('Face pull', 3, 18, 60),
      s('Rosca martelo', 3, 12, 60),
      s('Tríceps testa (barra W)', 3, 12, 60),
    ]),
    make('Lower B (Volume)', [
      s('Levantamento terra', 3, 8, 120),
      s('Hip thrust (elevação pélvica)', 4, 12, 90),
      s('Afundo caminhando (halteres)', 3, 10, 90),
      s('Cadeira extensora', 3, 15, 60),
      s('Panturrilha sentado', 4, 18, 45),
    ]),
    make('Cardio Zona 2', [c('Caminhada inclinada (esteira)', 20)]),
    make('Cardio Intervalado', [c('HIIT intervalado', 25)]),
  ];
}
