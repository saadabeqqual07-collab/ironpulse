// src/lib/storage.ts
import {
  Exercise,
  FoodEntry,
  NutritionGoals,
  WeightEntry,
  WorkoutSession,
  WorkoutTemplate,
} from '@/types/fitness';
import {
  DEFAULT_EXERCISES,
  DEFAULT_GOALS,
  DEFAULT_TEMPLATES,
  generateSeedFood,
  generateSeedSessions,
  generateSeedWeights,
} from './seedData';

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

export function loadFitnessData(): FitnessStoreData {
  if (typeof window === 'undefined') {
    return {
      exercises: DEFAULT_EXERCISES,
      templates: DEFAULT_TEMPLATES,
      sessions: [],
      foodEntries: [],
      goals: DEFAULT_GOALS,
      weights: [],
    };
  }

  if (!localStorage.getItem(KEYS.INIT)) {
    const seeded: FitnessStoreData = {
      exercises: DEFAULT_EXERCISES,
      templates: DEFAULT_TEMPLATES,
      sessions: generateSeedSessions(),
      foodEntries: generateSeedFood(),
      goals: DEFAULT_GOALS,
      weights: generateSeedWeights(),
    };
    saveFitnessData(seeded);
    localStorage.setItem(KEYS.INIT, 'true');
    return seeded;
  }

  try {
    return {
      exercises: JSON.parse(localStorage.getItem(KEYS.EXERCISES) || 'null') ?? DEFAULT_EXERCISES,
      templates: JSON.parse(localStorage.getItem(KEYS.TEMPLATES) || 'null') ?? DEFAULT_TEMPLATES,
      sessions: JSON.parse(localStorage.getItem(KEYS.SESSIONS) || 'null') ?? [],
      foodEntries: JSON.parse(localStorage.getItem(KEYS.FOOD) || 'null') ?? [],
      goals: JSON.parse(localStorage.getItem(KEYS.GOALS) || 'null') ?? DEFAULT_GOALS,
      weights: JSON.parse(localStorage.getItem(KEYS.WEIGHTS) || 'null') ?? [],
    };
  } catch {
    return {
      exercises: DEFAULT_EXERCISES,
      templates: DEFAULT_TEMPLATES,
      sessions: [],
      foodEntries: [],
      goals: DEFAULT_GOALS,
      weights: [],
    };
  }
}

export function saveFitnessData(data: FitnessStoreData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.EXERCISES, JSON.stringify(data.exercises));
  localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(data.templates));
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(data.sessions));
  localStorage.setItem(KEYS.FOOD, JSON.stringify(data.foodEntries));
  localStorage.setItem(KEYS.GOALS, JSON.stringify(data.goals));
  localStorage.setItem(KEYS.WEIGHTS, JSON.stringify(data.weights));
}

export function restoreSeedData(): FitnessStoreData {
  const seeded: FitnessStoreData = {
    exercises: DEFAULT_EXERCISES,
    templates: DEFAULT_TEMPLATES,
    sessions: generateSeedSessions(),
    foodEntries: generateSeedFood(),
    goals: DEFAULT_GOALS,
    weights: generateSeedWeights(),
  };
  saveFitnessData(seeded);
  return seeded;
}