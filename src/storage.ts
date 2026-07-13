import type {
  AppData,
  ExerciseTemplate,
  SessionExercise,
  WorkoutSession,
  WorkoutTemplate,
} from './types';

const STORAGE_KEY = 'dieta-treino-app';

export const emptyData: AppData = {
  schemaVersion: 2,
  profile: null,
  templates: [],
  sessions: [],
  measurements: [],
  foodLogs: [],
  customFoods: [],
  customExercises: [],
  todos: [],
};

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function migrateTemplate(t: WorkoutTemplate): WorkoutTemplate {
  return {
    ...t,
    exercises: (t.exercises ?? []).map(
      (e): ExerciseTemplate => ({ ...e, type: e.type ?? 'strength' }),
    ),
  };
}

function migrateSession(s: WorkoutSession): WorkoutSession {
  return {
    ...s,
    exercises: (s.exercises ?? []).map(
      (e): SessionExercise => ({
        ...e,
        type: e.type ?? 'strength',
        sets: e.sets ?? [],
      }),
    ),
  };
}

export function migrate(data: Partial<AppData>): AppData {
  return {
    schemaVersion: 2,
    profile: data.profile ?? null,
    templates: (data.templates ?? []).map(migrateTemplate),
    sessions: (data.sessions ?? []).map(migrateSession),
    measurements: data.measurements ?? [],
    foodLogs: data.foodLogs ?? [],
    customFoods: data.customFoods ?? [],
    customExercises: data.customExercises ?? [],
    todos: data.todos ?? [],
  };
}

/** Dados antigos gravados no localStorage antes da migração para Firestore. */
export function loadLegacyLocalData(): AppData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return migrate(parsed);
  } catch {
    return null;
  }
}

export function clearLegacyLocalData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function exportData(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `dieta-treino-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importData(file: File): Promise<AppData> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<AppData>;
  return migrate(parsed);
}
