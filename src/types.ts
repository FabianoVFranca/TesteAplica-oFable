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
  inclinePercent?: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  description?: string;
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
  inclinePercent?: number | null;
  caloriesKcal?: number | null; // calorias medidas pelo relógio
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

export type WeightGoal = 'lose' | 'maintain' | 'gain';

export interface MacroPercents {
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface Profile {
  sex: Sex;
  heightCm: number;
  birthDate?: string;
  weightKg?: number;
  activityLevel?: ActivityLevel;
  goal?: WeightGoal; // perder, manter ou ganhar peso (default: lose)
  deficitPercent?: number; // usado quando goal = lose
  surplusPercent?: number; // usado quando goal = gain
  macroPercents?: MacroPercents; // se definido, macros por % das kcal (senão g/kg)
}

export interface FoodPer100 {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export type FoodSource = 'taco' | 'custom';

export type FoodUnit = 'g' | 'ml' | 'porcao';

export interface FoodEntry {
  id: string;
  name: string;
  source: FoodSource;
  grams: number; // equivalente em g/ml (base dos totais)
  per100: FoodPer100;
  // como o usuário digitou (entradas antigas só têm grams)
  quantity?: number;
  unit?: FoodUnit;
}

export interface FoodDayLog {
  id: string; // YYYY-MM-DD (um doc por dia)
  date: string; // YYYY-MM-DD
  entries: FoodEntry[];
}

// Alimento criado pelo usuário (reutilizável)
export interface CustomFood {
  id: string;
  name: string;
  per100: FoodPer100;
  unit: 'g' | 'ml'; // base do per100 (100 g ou 100 ml)
  portionGrams?: number; // "1 porção = X g/ml" (habilita a unidade porção)
}

// Exercício criado pelo usuário (reutilizável no catálogo/seletor)
export interface CustomExercise {
  id: string;
  name: string;
  type: ExerciseType;
  muscles?: ExerciseMuscles;
  createdAt: string;
}

export interface TodoItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm (opcional)
  done: boolean;
  notes?: string;
  createdAt: string;
  completedAt?: string | null;
}

export interface AppData {
  schemaVersion: 2;
  profile: Profile | null;
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  measurements: Measurement[];
  foodLogs: FoodDayLog[];
  customFoods: CustomFood[];
  customExercises: CustomExercise[];
  todos: TodoItem[];
}
