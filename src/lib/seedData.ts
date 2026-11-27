// src/lib/seedData.ts
import {
  Exercise,
  FoodEntry,
  NutritionGoals,
  WeightEntry,
  WorkoutSession,
  WorkoutTemplate,
} from '@/types/fitness';

export const DEFAULT_GOALS: NutritionGoals = {
  calories: 2600,
  protein: 170,
  carbs: 290,
  fat: 75,
};

export const DEFAULT_EXERCISES: Exercise[] = [
  { id: 'ex-bench', name: 'Bench Press', muscleGroup: 'Chest' },
  { id: 'ex-incline-db', name: 'Incline DB Press', muscleGroup: 'Chest' },
  { id: 'ex-lat-pull', name: 'Lat Pulldown', muscleGroup: 'Back' },
  { id: 'ex-cable-row', name: 'Seated Cable Row', muscleGroup: 'Back' },
  { id: 'ex-squat', name: 'Barbell Squat', muscleGroup: 'Legs' },
  { id: 'ex-rdl', name: 'Romanian Deadlift', muscleGroup: 'Legs' },
  { id: 'ex-lunges', name: 'Walking Lunges', muscleGroup: 'Legs' },
  { id: 'ex-ohp', name: 'Overhead Press', muscleGroup: 'Shoulders' },
  { id: 'ex-lat-raise', name: 'Lateral Raises', muscleGroup: 'Shoulders' },
  { id: 'ex-bicep-curl', name: 'EZ-Bar Bicep Curl', muscleGroup: 'Arms' },
  { id: 'ex-tricep-push', name: 'Tricep Rope Pushdown', muscleGroup: 'Arms' },
];

export const DEFAULT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'tpl-upper',
    name: 'Upper Body',
    exerciseIds: ['ex-bench', 'ex-lat-pull', 'ex-incline-db', 'ex-cable-row', 'ex-lat-raise'],
  },
  {
    id: 'tpl-lower',
    name: 'Lower Body',
    exerciseIds: ['ex-squat', 'ex-rdl', 'ex-lunges'],
  },
  {
    id: 'tpl-arms-shoulders',
    name: 'Arms & Shoulders',
    exerciseIds: ['ex-ohp', 'ex-lat-raise', 'ex-bicep-curl', 'ex-tricep-push'],
  },
];

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function generateSeedFood(): FoodEntry[] {
  const today = getTodayKey();
  return [
    {
      id: 'f-1',
      name: 'Chicken Breast, Rice & Olive Oil',
      calories: 780,
      protein: 62,
      carbs: 85,
      fat: 18,
      date: today,
    },
    {
      id: 'f-2',
      name: 'Greek Yogurt, Oats & Banana',
      calories: 620,
      protein: 42,
      carbs: 82,
      fat: 12,
      date: today,
    },
    {
      id: 'f-3',
      name: '4 Whole Eggs + Toast',
      calories: 560,
      protein: 34,
      carbs: 48,
      fat: 24,
      date: today,
    },
  ];
}

export function generateSeedWeights(): WeightEntry[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const entries = [73.4, 73.6, 73.9, 74.1, 74.0, 74.4, 74.7, 74.9];
  return entries.map((w, idx) => ({
    id: `w-${idx}`,
    weightKg: w,
    date: new Date(now - (entries.length - 1 - idx) * 4 * day).toISOString(),
  }));
}

export function generateSeedSessions(): WorkoutSession[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const weeks = [
    { offsetDays: 38, bench: 65, squat: 85, rdl: 80, lat: 55, ohp: 40, curl: 25 },
    { offsetDays: 31, bench: 67.5, squat: 87.5, rdl: 82.5, lat: 55, ohp: 40, curl: 27.5 },
    { offsetDays: 24, bench: 70, squat: 90, rdl: 85, lat: 60, ohp: 42.5, curl: 27.5 },
    { offsetDays: 17, bench: 70, squat: 92.5, rdl: 90, lat: 60, ohp: 45, curl: 30 },
    { offsetDays: 9, bench: 72.5, squat: 95, rdl: 92.5, lat: 62.5, ohp: 45, curl: 30 },
    { offsetDays: 2, bench: 75, squat: 100, rdl: 95, lat: 65, ohp: 47.5, curl: 32.5 },
  ];

  const sessions: WorkoutSession[] = [];
  weeks.forEach((w, idx) => {
    sessions.push({
      id: `seed-upper-${idx}`,
      templateId: 'tpl-upper',
      name: 'Upper Body',
      date: new Date(now - w.offsetDays * day).toISOString(),
      durationMinutes: 58,
      exercises: [
        {
          exerciseId: 'ex-bench',
          sets: [
            { id: `s1-${idx}`, weight: w.bench, reps: 8, completed: true },
            { id: `s2-${idx}`, weight: w.bench, reps: 8, completed: true },
          ],
        },
        {
          exerciseId: 'ex-lat-pull',
          sets: [
            { id: `s4-${idx}`, weight: w.lat, reps: 10, completed: true },
            { id: `s5-${idx}`, weight: w.lat, reps: 10, completed: true },
          ],
        },
      ],
    });
    sessions.push({
      id: `seed-lower-${idx}`,
      templateId: 'tpl-lower',
      name: 'Lower Body',
      date: new Date(now - (w.offsetDays - 1) * day).toISOString(),
      durationMinutes: 64,
      exercises: [
        {
          exerciseId: 'ex-squat',
          sets: [
            { id: `l1-${idx}`, weight: w.squat, reps: 8, completed: true },
            { id: `l2-${idx}`, weight: w.squat, reps: 7, completed: true },
          ],
        },
        {
          exerciseId: 'ex-rdl',
          sets: [
            { id: `l4-${idx}`, weight: w.rdl, reps: 10, completed: true },
            { id: `l5-${idx}`, weight: w.rdl, reps: 9, completed: true },
          ],
        },
      ],
    });
  });
  return sessions;
}