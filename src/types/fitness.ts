export type MuscleGroup = 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Arms' | 'Core';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  exerciseIds: string[];
}

export interface LoggedSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  sets: LoggedSet[];
}

export interface WorkoutSession {
  id: string;
  templateId?: string;
  name: string;
  date: string;
  durationMinutes: number;
  exercises: LoggedExercise[];
}

export interface FoodEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string; // YYYY-MM-DD
}

export interface NutritionGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface WeightEntry {
  id: string;
  weightKg: number;
  date: string; // ISO string
  note?: string;
}

export interface ExerciseProgression {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  currentWeekMax: number | null;
  previousWeekMax: number | null;
  weeklyDelta: number;
  currentMonthMax: number | null;
  previousMonthMax: number | null;
  monthlyDelta: number;
  allTimePR: number;
  estimated1RM: number;
  history: {
    date: string;
    shortDate: string;
    maxWeight: number;
    totalVolume: number;
    bestSetReps: number;
  }[];
}