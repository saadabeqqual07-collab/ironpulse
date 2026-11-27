'use client';

import { useMemo, useState } from 'react';
import {
  ExerciseProgression,
  FoodEntry,
  NutritionGoals,
  WeightEntry,
  WorkoutSession,
} from '@/types/fitness';
import { DeltaBadge } from './DeltaBadge';
import {
  Sparkles,
  Flame,
  Dumbbell,
  Scale,
  ChevronRight,
  CalendarDays,
  Download,
} from 'lucide-react';

interface SummaryViewProps {
  progressions: ExerciseProgression[];
  sessions: WorkoutSession[];
  foodEntries: FoodEntry[];
  goals: NutritionGoals;
  weights: WeightEntry[];
  onSelectExercise: (exerciseId: string) => void;
  onOpenNutrition: () => void;
  onOpenWorkoutLog?: () => void;
  onExportData?: () => void;
}

const MACRO_COLORS = {
  protein: '#FA114F',
  carbs: '#00D4FF',
  fat: '#A4FF00',
} as const;

function getWeightKg(entry: WeightEntry | undefined): number {
  if (!entry) return 0;
  const raw = entry as unknown as Record<string, unknown>;
  const val = raw.weightKg ?? raw.weight ?? raw.value ?? 0;
  return Number(val) || 0;
}

function getWeeklyDeltaKg(item: ExerciseProgression): number {
  const raw = item as unknown as Record<string, unknown>;
  const val = raw.weeklyDeltaKg ?? raw.weeklyDelta ?? raw.deltaKg ?? 0;
  return Number(val) || 0;
}

function getMonthlyDeltaKg(item: ExerciseProgression): number {
  const raw = item as unknown as Record<string, unknown>;
  const val = raw.monthlyDeltaKg ?? raw.monthlyDelta ?? 0;
  return Number(val) || 0;
}

function getLatestLiftKg(item: ExerciseProgression): number {
  const raw = item as unknown as Record<string, unknown>;
  if (Array.isArray(raw.history) && raw.history.length > 0) {
    const last = raw.history[raw.history.length - 1] as Record<string, unknown>;
    return Number(last?.weight ?? last?.weightKg ?? 0) || 0;
  }
  return Number(raw.latestWeight ?? raw.currentWeight ?? 0) || 0;
}

function calcRingOffset(current: number, goal: number, radius: number): number {
  const safeGoal = Math.max(1, Number(goal) || 1);
  const ratio = Math.min(1, Math.max(0, (Number(current) || 0) / safeGoal));
  const circumference = 2 * Math.PI * radius;
  return circumference - ratio * circumference;
}

export function SummaryView({
  progressions,
  sessions,
  foodEntries,
  goals,
  weights,
  onSelectExercise,
  onOpenNutrition,
  onOpenWorkoutLog,
  onExportData,
}: SummaryViewProps) {
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState(
    'How did I do today on calories, protein, and lifts?'
  );
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [backupSaved, setBackupSaved] = useState(false);

  const safeProgressions = Array.isArray(progressions) ? progressions : [];
  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeFoodEntries = Array.isArray(foodEntries) ? foodEntries : [];
  const safeWeights = Array.isArray(weights) ? weights : [];

  const todayStr = new Date().toISOString().slice(0, 10);

  const todayNutrition = useMemo(() => {
    const todays = safeFoodEntries.filter(
      (f) => typeof f.date === 'string' && f.date.slice(0, 10) === todayStr
    );
    return todays.reduce(
      (acc, item) => ({
        calories: acc.calories + (Number(item.calories) || 0),
        protein: acc.protein + (Number(item.protein) || 0),
        carbs: acc.carbs + (Number(item.carbs) || 0),
        fat: acc.fat + (Number(item.fat) || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [safeFoodEntries, todayStr]);

  const latestWeight = safeWeights[safeWeights.length - 1];
  const prevWeight =
    safeWeights.length > 1 ? safeWeights[safeWeights.length - 2] : undefined;
  const latestWeightKg = getWeightKg(latestWeight);
  const prevWeightKg = getWeightKg(prevWeight);
  const weightDelta =
    latestWeight && prevWeight
      ? Number((latestWeightKg - prevWeightKg).toFixed(1))
      : 0;

  const sessionsLast7Days = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return safeSessions.filter((s) => {
      const ts = new Date(s.date).getTime();
      return !Number.isNaN(ts) && ts >= sevenDaysAgo;
    }).length;
  }, [safeSessions]);

  const activeLifts = useMemo(() => {
    return safeProgressions.filter((item) => getLatestLiftKg(item) > 0);
  }, [safeProgressions]);

  const handleBackupClick = () => {
    if (!onExportData) return;
    onExportData();
    setBackupSaved(true);
    setTimeout(() => setBackupSaved(false), 2500);
  };

  const askAI = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiReply(null);
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: aiPrompt,
          caloriesToday: todayNutrition.calories,
          calorieGoal: goals.calories,
          proteinToday: todayNutrition.protein,
          proteinGoal: goals.protein,
          latestWeight: latestWeight ? latestWeightKg : null,
          recentPRs: safeProgressions.map(
            (p) => `${p.exerciseName} (${getLatestLiftKg(p)} kg)`
          ),
        }),
      });
      const data = await res.json();
      setAiReply(data.reply ?? 'No response returned.');
    } catch {
      setAiReply('Could not reach AI coach right now. Check your connection.');
    } finally {
      setAiLoading(false);
    }
  };

  const calorieGoal = Math.max(1, Number(goals.calories) || 2000);
  const remainingCalories = goals.calories - todayNutrition.calories;
  const calorieRatio = Math.max(0, todayNutrition.calories / calorieGoal);
  const goalPercent = Math.min(100, Math.round(calorieRatio * 100));
  const isOverGoal = todayNutrition.calories > goals.calories;

  // Concentric macro data rings
  const proteinRadius = 46;
  const carbsRadius = 37;
  const fatRadius = 28;

  const proteinCircumference = 2 * Math.PI * proteinRadius;
  const carbsCircumference = 2 * Math.PI * carbsRadius;
  const fatCircumference = 2 * Math.PI * fatRadius;

  const proteinOffset = calcRingOffset(
    todayNutrition.protein,
    goals.protein,
    proteinRadius
  );
  const carbsOffset = calcRingOffset(
    todayNutrition.carbs,
    goals.carbs,
    carbsRadius
  );
  const fatOffset = calcRingOffset(todayNutrition.fat, goals.fat, fatRadius);

  const DeltaBadgeComp = DeltaBadge as unknown as React.ComponentType<
    Record<string, unknown>
  >;

  return (
    <div className="space-y-5 pb-28">
      {/* Header with Backup & Log buttons */}
      <div className="pt-2 flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
            Today
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white mt-0.5">
            Summary
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {onExportData && (
            <button
              type="button"
              onClick={handleBackupClick}
              className="px-3 py-2 rounded-xl bg-[#1C1C1E] border border-[#2C2C2E] hover:border-[#A4FF00]/60 text-xs font-bold text-[#A4FF00] flex items-center gap-1 active:scale-95 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{backupSaved ? 'Saved' : 'Backup'}</span>
            </button>
          )}
          {onOpenWorkoutLog && (
            <button
              type="button"
              onClick={onOpenWorkoutLog}
              className="px-3 py-2 rounded-xl bg-[#1C1C1E] border border-[#2C2C2E] hover:border-[#00D4FF]/60 text-xs font-bold text-[#00D4FF] flex items-center gap-1.5 active:scale-95 transition"
            >
              <CalendarDays className="w-4 h-4" />
              <span>Log</span>
            </button>
          )}
        </div>
      </div>

      {/* AI Coach Prompt Card */}
      <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3">
        <button
          type="button"
          onClick={() => setAiOpen((prev) => !prev)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#00D4FF]/15 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#00D4FF]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Ask AI about your day
              </p>
              <p className="text-xs text-[#8E8E93]">
                Nutrition, recovery &amp; progressive overload check-in
              </p>
            </div>
          </div>
          <ChevronRight
            className={`w-4 h-4 text-[#8E8E93] transition-transform ${
              aiOpen ? 'rotate-90' : ''
            }`}
          />
        </button>

        {aiOpen && (
          <div className="pt-2 border-t border-[#2C2C2E] space-y-2.5">
            <div className="flex gap-2">
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') askAI();
                }}
                placeholder="Ask about calories, protein, or lifts..."
                className="flex-1 bg-[#2C2C2E] text-white text-sm rounded-xl px-3 py-2 outline-none focus:ring-1 focus:ring-[#00D4FF]"
              />
              <button
                type="button"
                onClick={askAI}
                disabled={aiLoading}
                className="px-4 py-2 rounded-xl bg-[#00D4FF] text-black font-semibold text-sm disabled:opacity-50"
              >
                {aiLoading ? '...' : 'Ask'}
              </button>
            </div>
            {aiReply && (
              <p className="text-xs leading-relaxed text-[#E5E5EA] bg-[#141416] rounded-xl p-3 border border-[#2C2C2E]">
                {aiReply}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Calories & Colored Macros Card with Data View Rings */}
      <button
        type="button"
        onClick={onOpenNutrition}
        className="w-full text-left bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3 active:scale-[0.99] transition"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#FA114F]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              Today&apos;s Calories
            </span>
          </div>
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full tabular-nums ${
              !isOverGoal
                ? 'bg-[#00D4FF]/15 text-[#00D4FF]'
                : 'bg-[#FA114F]/15 text-[#FA114F]'
            }`}
          >
            {remainingCalories >= 0
              ? `${remainingCalories} left`
              : `${Math.abs(remainingCalories)} over`}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Macro Data Circles (Protein / Carbs / Fat) */}
          <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
            <svg
              className="w-28 h-28 -rotate-90"
              viewBox="0 0 112 112"
              aria-label="Macro progress rings"
            >
              {/* Protein outer circle */}
              <circle
                cx="56"
                cy="56"
                r={proteinRadius}
                fill="none"
                stroke="#FA114F"
                strokeOpacity="0.18"
                strokeWidth="5.5"
              />
              <circle
                cx="56"
                cy="56"
                r={proteinRadius}
                fill="none"
                stroke={MACRO_COLORS.protein}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={proteinCircumference}
                strokeDashoffset={proteinOffset}
                className="transition-all duration-300"
              />

              {/* Carbs middle circle */}
              <circle
                cx="56"
                cy="56"
                r={carbsRadius}
                fill="none"
                stroke="#00D4FF"
                strokeOpacity="0.18"
                strokeWidth="5.5"
              />
              <circle
                cx="56"
                cy="56"
                r={carbsRadius}
                fill="none"
                stroke={MACRO_COLORS.carbs}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={carbsCircumference}
                strokeDashoffset={carbsOffset}
                className="transition-all duration-300"
              />

              {/* Fat inner circle */}
              <circle
                cx="56"
                cy="56"
                r={fatRadius}
                fill="none"
                stroke="#A4FF00"
                strokeOpacity="0.18"
                strokeWidth="5.5"
              />
              <circle
                cx="56"
                cy="56"
                r={fatRadius}
                fill="none"
                stroke={MACRO_COLORS.fat}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={fatCircumference}
                strokeDashoffset={fatOffset}
                className="transition-all duration-300"
              />
            </svg>

            <span className="absolute text-xs font-bold text-white tabular-nums">
              {goalPercent}%
            </span>
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-xl font-bold text-white">
                {todayNutrition.calories}
              </span>
              <span className="text-xs text-[#8E8E93]">
                / {goals.calories} kcal
              </span>
            </div>
            <p className="text-[11px] text-[#8E8E93] tabular-nums">
              <span
                className={`font-semibold ${
                  isOverGoal ? 'text-[#FA114F]' : 'text-[#A4FF00]'
                }`}
              >
                {goalPercent}%
              </span>{' '}
              of calorie goal
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] font-semibold tabular-nums">
              <span className="px-1.5 py-0.5 rounded bg-[#FA114F]/15 text-[#FA114F]">
                P
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#00D4FF]/15 text-[#00D4FF]">
                C
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#A4FF00]/15 text-[#A4FF00]">
                F
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] tabular-nums">
          <div className="bg-[#2C2C2E]/70 border border-[#FA114F]/30 rounded-xl p-2">
            <span className="text-[#FA114F] font-semibold block">Protein</span>
            <span className="font-bold text-[#FA114F]">
              {todayNutrition.protein}g
            </span>
            <span className="text-[#8E8E93]"> / {goals.protein}g</span>
          </div>
          <div className="bg-[#2C2C2E]/70 border border-[#00D4FF]/30 rounded-xl p-2">
            <span className="text-[#00D4FF] font-semibold block">Carbs</span>
            <span className="font-bold text-[#00D4FF]">
              {todayNutrition.carbs}g
            </span>
            <span className="text-[#8E8E93]"> / {goals.carbs}g</span>
          </div>
          <div className="bg-[#2C2C2E]/70 border border-[#A4FF00]/30 rounded-xl p-2">
            <span className="text-[#A4FF00] font-semibold block">Fat</span>
            <span className="font-bold text-[#A4FF00]">
              {todayNutrition.fat}g
            </span>
            <span className="text-[#8E8E93]"> / {goals.fat}g</span>
          </div>
        </div>
      </button>

      {/* Sessions & Body Weight Row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
            <Dumbbell className="w-3.5 h-3.5 text-[#A4FF00]" />
            <span>Sessions (7d)</span>
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">
            {sessionsLast7Days}
          </p>
          <p className="text-xs text-[#8E8E93] tabular-nums">
            {safeSessions.length} total logged
          </p>
        </div>

        <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
            <Scale className="w-3.5 h-3.5 text-[#00D4FF]" />
            <span>Body Weight</span>
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">
            {latestWeight ? `${latestWeightKg} kg` : '--'}
          </p>
          {latestWeight && prevWeight ? (
            <DeltaBadgeComp value={weightDelta} unit="kg" />
          ) : (
            <p className="text-xs text-[#8E8E93]">Log weight in Fuel &amp; Wt</p>
          )}
        </div>
      </div>

      {/* Active Lifts & Progression */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#8E8E93]">
            Recent Lifts
          </h2>
          <button
            type="button"
            onClick={() =>
              onSelectExercise(safeProgressions[0]?.exerciseId ?? '')
            }
            className="text-xs font-semibold text-[#A4FF00]"
          >
            All Exercises
          </button>
        </div>

        {activeLifts.length === 0 ? (
          <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 text-xs text-[#8E8E93] text-center">
            No lifts logged yet. Start a workout to track your top weights.
          </div>
        ) : (
          <div className="space-y-2">
            {activeLifts.map((item) => {
              const weeklyDelta = getWeeklyDeltaKg(item);
              const monthlyDelta = getMonthlyDeltaKg(item);
              const hasDelta = weeklyDelta !== 0 || monthlyDelta !== 0;

              return (
                <button
                  key={item.exerciseId}
                  type="button"
                  onClick={() => onSelectExercise(item.exerciseId)}
                  className="w-full bg-[#1C1C1E] border border-[#2C2C2E] hover:border-[#3A3A3C] rounded-2xl px-4 py-3 flex items-center justify-between text-left active:scale-[0.99] transition"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-semibold text-white truncate">
                      {item.exerciseName}
                    </p>
                    <p className="text-xs text-[#8E8E93] mt-0.5">
                      {hasDelta ? (
                        <span className="tabular-nums">
                          {weeklyDelta !== 0 && (
                            <span
                              className={
                                weeklyDelta > 0
                                  ? 'text-[#A4FF00] font-semibold mr-2'
                                  : 'text-[#FA114F] font-semibold mr-2'
                              }
                            >
                              {weeklyDelta > 0 ? `+${weeklyDelta}` : weeklyDelta}{' '}
                              kg wk
                            </span>
                          )}
                          {monthlyDelta !== 0 && (
                            <span>
                              {monthlyDelta > 0
                                ? `+${monthlyDelta}`
                                : monthlyDelta}{' '}
                              kg mo
                            </span>
                          )}
                        </span>
                      ) : (
                        <span>{item.muscleGroup || 'Top lift'}</span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-base font-bold text-white tabular-nums">
                      {getLatestLiftKg(item)} kg
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#8E8E93]" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}