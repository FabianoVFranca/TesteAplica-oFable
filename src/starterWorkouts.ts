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
    make('Upper A — Peito força + costas', [
      s('Supino reto (barra)', 4, 8, 120),
      s('Supino inclinado (halteres)', 3, 10, 90),
      s('Crucifixo máquina (peck deck)', 3, 14, 60),
      s('Remada curvada (barra)', 4, 10, 120),
      s('Puxada alta (pegada aberta)', 3, 12, 90),
      s('Tríceps na polia (corda)', 3, 12, 60),
    ]),
    make('Lower A', [
      s('Agachamento livre (barra)', 4, 8, 120),
      s('Levantamento terra romeno (RDL)', 3, 10, 120),
      s('Leg press', 3, 12, 90),
      s('Panturrilha em pé', 4, 15, 45),
    ]),
    make('Upper B — Braços', [
      s('Barra fixa (pegada supinada)', 4, 10, 120),
      s('Desenvolvimento (halteres)', 3, 10, 90),
      s('Supino fechado', 3, 10, 90),
      s('Rosca direta (barra)', 4, 10, 75),
      s('Rosca martelo', 3, 12, 60),
      s('Tríceps testa (barra W)', 3, 12, 60),
      s('Tríceps na polia (corda)', 3, 14, 60),
      s('Elevação lateral', 3, 15, 60),
    ]),
    make('Lower B', [
      s('Agachamento búlgaro', 3, 10, 90),
      s('Hip thrust (elevação pélvica)', 4, 12, 90),
      s('Cadeira flexora', 3, 14, 60),
      s('Cadeira extensora', 3, 15, 60),
      s('Panturrilha sentado', 4, 18, 45),
    ]),
    make('Upper C — Peito definição + braço', [
      s('Supino inclinado (barra)', 4, 10, 120),
      s('Crossover polia alta', 3, 14, 60),
      s('Crucifixo inclinado', 3, 12, 60),
      s('Mergulho nas paralelas (peito)', 3, 10, 90),
      s('Face pull', 3, 18, 60),
      s('Rosca no cabo', 3, 14, 60),
      s('Tríceps francês (halter)', 3, 12, 60),
    ]),
    make('Abs & Core (love handles)', [
      s('Abdominal na roldana (cabo)', 3, 14, 45),
      s('Prancha lateral', 3, 1, 30),
      s('Russian twist', 3, 20, 45),
      s('Elevação de pernas', 3, 12, 45),
      s('Prancha', 3, 1, 30),
      s('Abdominal bicicleta', 3, 20, 45),
    ]),
    make('Cardio Zona 2', [c('Caminhada inclinada (esteira)', 20)]),
    make('Cardio Intervalado', [c('HIIT intervalado', 25)]),
  ];
}
