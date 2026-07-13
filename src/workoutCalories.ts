import type { WorkoutSession } from './types';

function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

/** Soma as calorias (relógio) de um treino, considerando todos os exercícios. */
function sessionCalories(session: WorkoutSession): number {
  return session.exercises.reduce(
    (sum, ex) => sum + (ex.caloriesKcal ?? 0),
    0,
  );
}

/**
 * Total de calorias gastas em treino num dia (YYYY-MM-DD), somando cardio e
 * musculação. Inclui um rascunho de sessão em andamento, se for do mesmo dia.
 */
export function exerciseCaloriesForDay(
  sessions: WorkoutSession[],
  date: string,
  draft?: WorkoutSession | null,
): number {
  let total = sessions
    .filter((s) => s.finishedAt && dayOf(s.startedAt) === date)
    .reduce((sum, s) => sum + sessionCalories(s), 0);
  if (draft && dayOf(draft.startedAt) === date) {
    total += sessionCalories(draft);
  }
  return total;
}

/** Lê o rascunho de sessão do localStorage para o usuário atual. */
export function readDraftSession(uid: string | undefined): WorkoutSession | null {
  try {
    const raw = localStorage.getItem(`treino-draft-${uid ?? 'local'}`);
    return raw ? (JSON.parse(raw) as WorkoutSession) : null;
  } catch {
    return null;
  }
}
