export type ExerciseType = 'strength' | 'cardio';

export type MuscleGroup =
  | 'peito'
  | 'costas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'antebraco'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'panturrilha'
  | 'core'
  | 'cardio';

export interface MuscleRef {
  group: MuscleGroup;
  subgroup: string;
}

export interface ExerciseMuscles {
  primary: MuscleRef;
  secondary: MuscleRef[];
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  type: ExerciseType;
  muscles?: ExerciseMuscles;
  // musculação
  sets: number;
  reps: number;
  restSeconds: number;
  weight?: number;
  // cardio
  durationMin?: number;
  distanceKm?: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: ExerciseTemplate[];
  createdAt: string;
  updatedAt: string;
}

export interface SessionSet {
  plannedReps: number;
  actualReps: number | null;
  weight: number | null;
  completedAt: string | null;
}

export interface SessionExercise {
  exerciseId: string;
  name: string;
  type: ExerciseType;
  muscles?: ExerciseMuscles;
  restSeconds: number;
  sets: SessionSet[];
  // cardio (realizado)
  durationMin?: number | null;
  distanceKm?: number | null;
  completedAt?: string | null;
}

export interface WorkoutSession {
  id: string;
  templateId: string;
  templateName: string;
  startedAt: string;
  finishedAt: string | null;
  exercises: SessionExercise[];
  notes?: string;
}

export interface Measurement {
  id: string;
  date: string;
  weightKg: number;
  heightCm: number;
  neckCm: number;
  waistCm: number;
  hipCm?: number;
  bodyFatPercent: number;
  // medidas extras (opcionais)
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  shoulderCm?: number;
}

export type Sex = 'male' | 'female';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';

export interface Profile {
  sex: Sex;
  heightCm: number;
  birthDate?: string;
  weightKg?: number;
  activityLevel?: ActivityLevel;
  deficitPercent?: number;
}

export interface FoodPer100 {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export type FoodSource = 'taco' | 'off' | 'custom';

export interface FoodEntry {
  id: string;
  name: string;
  source: FoodSource;
  grams: number;
  per100: FoodPer100;
}

export interface FoodDayLog {
  id: string; // YYYY-MM-DD (um doc por dia)
  date: string; // YYYY-MM-DD
  entries: FoodEntry[];
}

export interface AppData {
  schemaVersion: 2;
  profile: Profile | null;
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  measurements: Measurement[];
  foodLogs: FoodDayLog[];
}
