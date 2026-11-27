// src/lib/storage.ts
import {
  Exercise,
  FoodEntry,
  NutritionGoals,
  WeightEntry,
  WorkoutSession,
  WorkoutTemplate,
} from '@/types/fitness';

const KEYS = {
  EXERCISES: 'ironpulse_v2_exercises',
  TEMPLATES: 'ironpulse_v2_templates',
  SESSIONS: 'ironpulse_v2_sessions',
  FOOD: 'ironpulse_v2_food',
  GOALS: 'ironpulse_v2_goals',
  WEIGHTS: 'ironpulse_v2_weights',
  INIT: 'ironpulse_v2_init',
};

export interface FitnessStoreData {
  exercises: Exercise[];
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  foodEntries: FoodEntry[];
  goals: NutritionGoals;
  weights: WeightEntry[];
}

export const DEFAULT_GOALS: NutritionGoals = {
  calories: 2000,
  protein: 170,
  carbs: 290,
  fat: 75,
} as NutritionGoals;

export const EMPTY_FITNESS_DATA: FitnessStoreData = {
  exercises: [],
  templates: [],
  sessions: [],
  foodEntries: [],
  goals: DEFAULT_GOALS,
  weights: [],
};

export function loadFitnessData(): FitnessStoreData {
  if (typeof window === 'undefined') {
    return {
      ...EMPTY_FITNESS_DATA,
      goals: { ...DEFAULT_GOALS },
    };
  }

  if (!localStorage.getItem(KEYS.INIT)) {
    const fresh: FitnessStoreData = {
      ...EMPTY_FITNESS_DATA,
      goals: { ...DEFAULT_GOALS },
    };
    saveFitnessData(fresh);
    localStorage.setItem(KEYS.INIT, 'true');
    return fresh;
  }

  try {
    return {
      exercises: JSON.parse(localStorage.getItem(KEYS.EXERCISES) || '[]') ?? [],
      templates: JSON.parse(localStorage.getItem(KEYS.TEMPLATES) || '[]') ?? [],
      sessions: JSON.parse(localStorage.getItem(KEYS.SESSIONS) || '[]') ?? [],
      foodEntries: JSON.parse(localStorage.getItem(KEYS.FOOD) || '[]') ?? [],
      goals: JSON.parse(localStorage.getItem(KEYS.GOALS) || 'null') ?? {
        ...DEFAULT_GOALS,
      },
      weights: JSON.parse(localStorage.getItem(KEYS.WEIGHTS) || '[]') ?? [],
    };
  } catch {
    return {
      ...EMPTY_FITNESS_DATA,
      goals: { ...DEFAULT_GOALS },
    };
  }
}

export function saveFitnessData(data: FitnessStoreData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.EXERCISES, JSON.stringify(data.exercises ?? []));
  localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(data.templates ?? []));
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(data.sessions ?? []));
  localStorage.setItem(KEYS.FOOD, JSON.stringify(data.foodEntries ?? []));
  localStorage.setItem(KEYS.GOALS, JSON.stringify(data.goals ?? DEFAULT_GOALS));
  localStorage.setItem(KEYS.WEIGHTS, JSON.stringify(data.weights ?? []));
}

export function resetFitnessData(): FitnessStoreData {
  const clean: FitnessStoreData = {
    ...EMPTY_FITNESS_DATA,
    goals: { ...DEFAULT_GOALS },
  };
  if (typeof window !== 'undefined') {
    saveFitnessData(clean);
    localStorage.setItem(KEYS.INIT, 'true');
  }
  return clean;
}