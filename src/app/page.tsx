'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Check,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Trash2,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { BottomNav, type NavTab } from '@/components/BottomNav';
import { ResetCacheSetting } from '@/components/ResetCacheSetting';

interface WorkoutSet {
  id: string;
  exercise: string;
  weightKg: number;
  reps: number;
}

interface MealEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface WeightEntry {
  id: string;
  weightKg: number;
  date: string;
}

interface Goals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface IronPulseData {
  workouts: WorkoutSet[];
  meals: MealEntry[];
  weights: WeightEntry[];
  goals: Goals;
}

const STORAGE_KEY = 'ironpulse_v2_data';
const GOALS_KEY = 'ironpulse_v2_goals';

const DEFAULT_GOALS: Goals = {
  calories: 2000,
  protein: 170,
  carbs: 290,
  fat: 75,
};

const EMPTY_DATA: IronPulseData = {
  workouts: [],
  meals: [],
  weights: [],
  goals: DEFAULT_GOALS,
};

const QUICK_EXERCISES = [
  'Bench Press',
  'Squat',
  'Romanian Deadlift',
  'Lat Pulldown',
  'Cable Row',
  'Overhead Press',
];

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function IronPulsePage() {
  const [activeTab, setActiveTab] = useState<NavTab>('summary');
  const [data, setData] = useState<IronPulseData>(EMPTY_DATA);
  const [hydrated, setHydrated] = useState(false);

  // Workout form state
  const [exercise, setExercise] = useState('Bench Press');
  const [weightInput, setWeightInput] = useState('');
  const [repsInput, setRepsInput] = useState('');

  // Meal form state
  const [mealName, setMealName] = useState('');
  const [caloriesInput, setCaloriesInput] = useState('');
  const [proteinInput, setProteinInput] = useState('');
  const [carbsInput, setCarbsInput] = useState('');
  const [fatInput, setFatInput] = useState('');

  // Weight form state
  const [bodyWeightInput, setBodyWeightInput] = useState('');

  // Exercise filter state
  const [selectedExercise, setSelectedExercise] = useState<string>('All');

  useEffect(() => {
    try {
      const rawData = window.localStorage.getItem(STORAGE_KEY);
      const rawGoals = window.localStorage.getItem(GOALS_KEY);

      const parsedGoals: Goals = rawGoals
        ? { ...DEFAULT_GOALS, ...JSON.parse(rawGoals) }
        : DEFAULT_GOALS;

      if (rawData) {
        const parsed = JSON.parse(rawData) as Partial<IronPulseData>;
        setData({
          workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
          meals: Array.isArray(parsed.meals) ? parsed.meals : [],
          weights: Array.isArray(parsed.weights) ? parsed.weights : [],
          goals: parsed.goals ? { ...parsedGoals, ...parsed.goals } : parsedGoals,
        });
      } else {
        setData({
          ...EMPTY_DATA,
          goals: parsedGoals,
        });
      }
    } catch {
      setData(EMPTY_DATA);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      window.localStorage.setItem(GOALS_KEY, JSON.stringify(data.goals));
    } catch {
      // Ignore storage write errors
    }
  }, [data, hydrated]);

  const totals = useMemo(() => {
    const calories = data.meals.reduce((acc, m) => acc + m.calories, 0);
    const protein = data.meals.reduce((acc, m) => acc + m.protein, 0);
    const carbs = data.meals.reduce((acc, m) => acc + m.carbs, 0);
    const fat = data.meals.reduce((acc, m) => acc + m.fat, 0);
    return { calories, protein, carbs, fat };
  }, [data.meals]);

  const caloriePercent = useMemo(() => {
    if (!data.goals.calories) return 0;
    return Math.min(100, Math.round((totals.calories / data.goals.calories) * 100));
  }, [totals.calories, data.goals.calories]);

  const caloriesRemaining = Math.max(0, data.goals.calories - totals.calories);
  const latestWeight = data.weights.length > 0 ? data.weights[0].weightKg : null;

  const exerciseNames = useMemo(() => {
    const unique = new Set<string>(QUICK_EXERCISES);
    for (const w of data.workouts) {
      if (w.exercise.trim()) unique.add(w.exercise.trim());
    }
    return ['All', ...Array.from(unique)];
  }, [data.workouts]);

  const filteredLifts = useMemo(() => {
    if (selectedExercise === 'All') return data.workouts;
    return data.workouts.filter(
      (w) => w.exercise.toLowerCase() === selectedExercise.toLowerCase()
    );
  }, [data.workouts, selectedExercise]);

  const handleAddSet = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    const r = parseInt(repsInput, 10);
    const cleanExercise = exercise.trim();
    if (!cleanExercise || Number.isNaN(w) || w <= 0 || Number.isNaN(r) || r <= 0) {
      return;
    }

    const newSet: WorkoutSet = {
      id: createId(),
      exercise: cleanExercise,
      weightKg: w,
      reps: r,
    };

    setData((prev) => ({
      ...prev,
      workouts: [newSet, ...prev.workouts],
    }));
    setWeightInput('');
    setRepsInput('');
  };

  const handleDeleteWorkout = (id: string) => {
    setData((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((item) => item.id !== id),
    }));
  };

  const handleAddMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const name = mealName.trim() || 'Logged Meal';
    const cal = parseFloat(caloriesInput) || 0;
    const pro = parseFloat(proteinInput) || 0;
    const carb = parseFloat(carbsInput) || 0;
    const f = parseFloat(fatInput) || 0;

    if (cal <= 0 && pro <= 0 && carb <= 0 && f <= 0) return;

    const entry: MealEntry = {
      id: createId(),
      name,
      calories: Math.round(cal),
      protein: Math.round(pro),
      carbs: Math.round(carb),
      fat: Math.round(f),
    };

    setData((prev) => ({
      ...prev,
      meals: [entry, ...prev.meals],
    }));

    setMealName('');
    setCaloriesInput('');
    setProteinInput('');
    setCarbsInput('');
    setFatInput('');
  };

  const handleDeleteMeal = (id: string) => {
    setData((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== id),
    }));
  };

  const handleAddWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const kg = parseFloat(bodyWeightInput);
    if (Number.isNaN(kg) || kg <= 0) return;

    const entry: WeightEntry = {
      id: createId(),
      weightKg: Number(kg.toFixed(1)),
      date: new Date().toLocaleDateString(),
    };

    setData((prev) => ({
      ...prev,
      weights: [entry, ...prev.weights],
    }));
    setBodyWeightInput('');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ironpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleResetComplete = () => {
    setData(EMPTY_DATA);
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <main
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 104px)' }}
        className="max-w-md mx-auto px-4 pt-5 space-y-4"
      >
        {activeTab === 'summary' && (
          <section className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold tracking-widest uppercase text-[#8E8E93]">
                  TODAY
                </p>
                <h1 className="text-3xl font-bold tracking-tight">Summary</h1>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-[#2C2C2E] text-xs font-semibold text-white hover:bg-[#2C2C2E] transition"
                >
                  Backup
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('workout')}
                  className="px-3 py-1.5 rounded-full bg-[#1C1C1E] border border-[#2C2C2E] text-xs font-semibold text-white hover:bg-[#2C2C2E] transition"
                >
                  Log
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('workout')}
              className="w-full text-left bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-[#3A3A3C] transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#2C2C2E] flex items-center justify-center text-[#38BDF8] shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    Ask AI about your day
                  </p>
                  <p className="text-xs text-[#8E8E93] truncate">
                    Nutrition, recovery &amp; progressive overload check-in
                  </p>
                </div>
              </div>
              <span className="text-[#8E8E93] text-sm">&rsaquo;</span>
            </button>

            <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#FA114F]" />
                  <span className="text-xs font-bold tracking-wider uppercase text-[#E5E5EA]">
                    TODAY&apos;S CALORIES
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#102A43] text-[#38BDF8] text-xs font-bold">
                  {caloriesRemaining} left
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-full bg-[#121214] border-4 border-[#2C2C2E] flex flex-col items-center justify-center shrink-0">
                  <span className="text-lg font-extrabold text-white">
                    {caloriePercent}%
                  </span>
                </div>

                <div className="space-y-1 min-w-0">
                  <p className="text-xl font-bold text-white">
                    {totals.calories}{' '}
                    <span className="text-sm font-normal text-[#8E8E93]">
                      / {data.goals.calories} kcal
                    </span>
                  </p>
                  <p className="text-xs text-[#8E8E93]">
                    {caloriePercent}% of calorie goal
                  </p>
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="px-2 py-0.5 rounded bg-[#2C1219] text-[#FA114F] text-[10px] font-bold">
                      P
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#102A43] text-[#38BDF8] text-[10px] font-bold">
                      C
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#1F290E] text-[#A4FF00] text-[10px] font-bold">
                      F
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#141416] border border-[#FA114F]/30 p-2.5">
                  <p className="text-xs font-semibold text-[#FA114F]">Protein</p>
                  <p className="text-xs font-bold text-white mt-0.5">
                    {totals.protein}g{' '}
                    <span className="text-[#8E8E93] font-normal">
                      / {data.goals.protein}g
                    </span>
                  </p>
                </div>

                <div className="rounded-xl bg-[#141416] border border-[#38BDF8]/30 p-2.5">
                  <p className="text-xs font-semibold text-[#38BDF8]">Carbs</p>
                  <p className="text-xs font-bold text-white mt-0.5">
                    {totals.carbs}g{' '}
                    <span className="text-[#8E8E93] font-normal">
                      / {data.goals.carbs}g
                    </span>
                  </p>
                </div>

                <div className="rounded-xl bg-[#141416] border border-[#A4FF00]/30 p-2.5">
                  <p className="text-xs font-semibold text-[#A4FF00]">Fat</p>
                  <p className="text-xs font-bold text-white mt-0.5">
                    {totals.fat}g{' '}
                    <span className="text-[#8E8E93] font-normal">
                      / {data.goals.fat}g
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-[#A4FF00]">
                  <Dumbbell className="w-4 h-4" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    SESSIONS (7D)
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-white">
                  {data.workouts.length}
                </p>
                <p className="text-xs text-[#8E8E93]">
                  {data.workouts.length} total logged
                </p>
              </div>

              <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-[#38BDF8]">
                  <Scale className="w-4 h-4" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    BODY WEIGHT
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-white">
                  {latestWeight !== null ? `${latestWeight} kg` : '--'}
                </p>
                <p className="text-xs text-[#8E8E93]">
                  {latestWeight !== null
                    ? 'Latest logged weight'
                    : 'Log weight in Fuel & Wt'}
                </p>
              </div>
            </div>

            <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                  RECENT LIFTS
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('exercises')}
                  className="text-xs font-semibold text-[#A4FF00] hover:underline"
                >
                  All Exercises
                </button>
              </div>

              {data.workouts.length === 0 ? (
                <p className="text-xs text-[#8E8E93] py-2">
                  No lifts logged yet. Start a workout to track your top weights.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.workouts.slice(0, 4).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between text-xs bg-[#141416] rounded-xl px-3 py-2.5 border border-[#2C2C2E]"
                    >
                      <span className="font-semibold text-white">
                        {item.exercise}
                      </span>
                      <span className="text-[#A4FF00] font-bold">
                        {item.weightKg} kg &times; {item.reps}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <ResetCacheSetting onResetComplete={handleResetComplete} />
          </section>
        )}

        {activeTab === 'workout' && (
          <section className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold tracking-widest uppercase text-[#8E8E93]">
                TRAINING
              </p>
              <h1 className="text-3xl font-bold tracking-tight">Workout</h1>
            </div>

            <form
              onSubmit={handleAddSet}
              className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3"
            >
              <label className="block text-xs font-semibold text-[#8E8E93]">
                Exercise
                <input
                  type="text"
                  value={exercise}
                  onChange={(e) => setExercise(e.target.value)}
                  placeholder="e.g. Bench Press"
                  className="mt-1.5 w-full rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FA114F]"
                />
              </label>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_EXERCISES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setExercise(name)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                      exercise === name
                        ? 'bg-[#FA114F] text-white'
                        : 'bg-[#2C2C2E] text-[#E5E5EA] hover:bg-[#3A3A3C]'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-[#8E8E93]">
                  Weight (kg)
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FA114F]"
                  />
                </label>

                <label className="block text-xs font-semibold text-[#8E8E93]">
                  Reps
                  <input
                    type="number"
                    min="1"
                    value={repsInput}
                    onChange={(e) => setRepsInput(e.target.value)}
                    placeholder="0"
                    className="mt-1.5 w-full rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FA114F]"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#FA114F] text-white text-sm font-bold flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
              >
                <Plus className="w-4 h-4" />
                <span>Log Set</span>
              </button>
            </form>

            <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                Logged Sets ({data.workouts.length})
              </h2>
              {data.workouts.length === 0 ? (
                <p className="text-xs text-[#8E8E93] py-2">
                  No sets logged yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.workouts.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between bg-[#141416] border border-[#2C2C2E] rounded-xl px-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{item.exercise}</p>
                        <p className="text-[#A4FF00] font-semibold">
                          {item.weightKg} kg &times; {item.reps} reps
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteWorkout(item.id)}
                        aria-label={`Delete ${item.exercise}`}
                        className="p-2 text-[#8E8E93] hover:text-[#FA114F] transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {activeTab === 'fuel' && (
          <section className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold tracking-widest uppercase text-[#8E8E93]">
                NUTRITION &amp; SCALE
              </p>
              <h1 className="text-3xl font-bold tracking-tight">Fuel &amp; Wt</h1>
            </div>

            <form
              onSubmit={handleAddMeal}
              className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3"
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                Log Meal
              </h2>
              <input
                type="text"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder="Meal name (e.g. Chicken & Rice)"
                className="w-full rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#38BDF8]"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="0"
                  value={caloriesInput}
                  onChange={(e) => setCaloriesInput(e.target.value)}
                  placeholder="Calories (kcal)"
                  className="rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="number"
                  min="0"
                  value={proteinInput}
                  onChange={(e) => setProteinInput(e.target.value)}
                  placeholder="Protein (g)"
                  className="rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#FA114F]"
                />
                <input
                  type="number"
                  min="0"
                  value={carbsInput}
                  onChange={(e) => setCarbsInput(e.target.value)}
                  placeholder="Carbs (g)"
                  className="rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#38BDF8]"
                />
                <input
                  type="number"
                  min="0"
                  value={fatInput}
                  onChange={(e) => setFatInput(e.target.value)}
                  placeholder="Fat (g)"
                  className="rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#A4FF00]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white text-sm font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Check className="w-4 h-4 text-[#A4FF00]" />
                <span>Add Meal</span>
              </button>
            </form>

            {data.meals.length > 0 && (
              <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                  Meals Today ({data.meals.length})
                </h2>
                <ul className="space-y-2">
                  {data.meals.map((meal) => (
                    <li
                      key={meal.id}
                      className="flex items-center justify-between bg-[#141416] border border-[#2C2C2E] rounded-xl px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{meal.name}</p>
                        <p className="text-[#8E8E93]">
                          {meal.calories} kcal &bull; {meal.protein}g P &bull;{' '}
                          {meal.carbs}g C &bull; {meal.fat}g F
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMeal(meal.id)}
                        aria-label={`Delete ${meal.name}`}
                        className="p-2 text-[#8E8E93] hover:text-[#FA114F] transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <form
              onSubmit={handleAddWeight}
              className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3"
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                Body Weight (kg)
              </h2>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={bodyWeightInput}
                  onChange={(e) => setBodyWeightInput(e.target.value)}
                  placeholder="e.g. 74.5"
                  className="flex-1 rounded-xl bg-[#141416] border border-[#2C2C2E] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#38BDF8] text-black text-xs font-bold shrink-0"
                >
                  Save
                </button>
              </div>
              {data.weights.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {data.weights.slice(0, 5).map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between text-xs text-[#E5E5EA] bg-[#141416] rounded-lg px-3 py-2 border border-[#2C2C2E]"
                    >
                      <span className="font-bold">{entry.weightKg} kg</span>
                      <span className="text-[#8E8E93]">{entry.date}</span>
                    </li>
                  ))}
                </ul>
              )}
            </form>
          </section>
        )}

        {activeTab === 'exercises' && (
          <section className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold tracking-widest uppercase text-[#8E8E93]">
                PROGRESSIVE OVERLOAD
              </p>
              <h1 className="text-3xl font-bold tracking-tight">Exercises</h1>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {exerciseNames.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedExercise(name)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedExercise === name
                      ? 'bg-[#2C2C2E] text-[#FA114F] border border-[#FA114F]/40'
                      : 'bg-[#1C1C1E] text-[#8E8E93] border border-[#2C2C2E] hover:text-white'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
                {selectedExercise === 'All'
                  ? 'All Logged Lifts'
                  : `${selectedExercise} History`}
              </h2>

              {filteredLifts.length === 0 ? (
                <p className="text-xs text-[#8E8E93] py-2">
                  No lifts recorded for this filter yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {filteredLifts.map((lift) => (
                    <li
                      key={lift.id}
                      className="flex items-center justify-between bg-[#141416] border border-[#2C2C2E] rounded-xl px-3 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-white">
                        {lift.exercise}
                      </span>
                      <span className="font-bold text-[#A4FF00]">
                        {lift.weightKg} kg &times; {lift.reps} reps
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelect={setActiveTab} />
    </div>
  );
}