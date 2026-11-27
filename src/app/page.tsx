'use client';

import { ResetCacheSetting } from '@/components/ResetCacheSetting';
import { useEffect, useMemo, useState } from 'react';
import {
  Exercise,
  ExerciseProgression,
  FoodEntry,
  NutritionGoals,
  WeightEntry,
  WorkoutSession,
  WorkoutTemplate,
} from '@/types/fitness';
import { loadFitnessData, saveFitnessData } from '@/lib/storage';
import { SummaryView } from '@/components/SummaryView';
import { WorkoutLoggerView } from '@/components/WorkoutLoggerView';
import { NutritionAndWeightView } from '@/components/NutritionAndWeightView';
import { ExerciseAnalyticsView } from '@/components/ExerciseAnalyticsView';
import { WorkoutHistoryLog } from '@/components/WorkoutHistoryLog';
import { LayoutGrid, Dumbbell, UtensilsCrossed, TrendingUp } from 'lucide-react';

type TabKey = 'summary' | 'workout' | 'fuel' | 'exercises';
type IronPulseData = ReturnType<typeof loadFitnessData>;

function parseTimestamp(dateStr: string): number {
  const parsed = new Date(dateStr).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function computeProgressions(data: IronPulseData): ExerciseProgression[] {
  const now = Date.now();
  const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const oneMonthAgo = now - 30 * 24 * 60 * 60 * 1000;

  const safeExercises = Array.isArray(data.exercises) ? data.exercises : [];
  const safeSessions = Array.isArray(data.sessions) ? data.sessions : [];

  return safeExercises.map((exercise) => {
    const sessionEntries: {
      sessionId: string;
      date: number;
      maxWeight: number;
      totalReps: number;
      totalVolume: number;
      bestSetText: string;
    }[] = [];

    for (const session of safeSessions) {
      const sTime = parseTimestamp(session.date);
      const sessionExercises = Array.isArray(session.exercises)
        ? session.exercises
        : [];
      for (const logged of sessionExercises) {
        if (logged.exerciseId === exercise.id) {
          const sets = Array.isArray(logged.sets) ? logged.sets : [];
          let maxWeight = 0;
          let totalReps = 0;
          let totalVolume = 0;
          let bestSetText = '—';

          for (const set of sets) {
            const w = Number(set.weight) || 0;
            const r = Number(set.reps) || 0;
            totalReps += r;
            totalVolume += w * r;
            if (w >= maxWeight) {
              maxWeight = w;
              bestSetText = `${w} kg × ${r}`;
            }
          }

          if (sets.length > 0) {
            sessionEntries.push({
              sessionId: session.id,
              date: sTime,
              maxWeight,
              totalReps,
              totalVolume,
              bestSetText,
            });
          }
        }
      }
    }

    const sortedEntries = [...sessionEntries].sort((a, b) => a.date - b.date);

    const latest = sortedEntries[sortedEntries.length - 1];
    const latestWeight = latest ? latest.maxWeight : 0;

    const priorWeekEntries = sortedEntries.filter((e) => e.date < oneWeekAgo);
    const baselineWeek =
      priorWeekEntries[priorWeekEntries.length - 1]?.maxWeight ?? latestWeight;

    const priorMonthEntries = sortedEntries.filter((e) => e.date < oneMonthAgo);
    const baselineMonth =
      priorMonthEntries[priorMonthEntries.length - 1]?.maxWeight ?? latestWeight;

    const weeklyDeltaKg = latest
      ? Number((latestWeight - baselineWeek).toFixed(1))
      : 0;
    const monthlyDeltaKg = latest
      ? Number((latestWeight - baselineMonth).toFixed(1))
      : 0;

    const history = sortedEntries.map((e, idx) => {
      const shortDate = new Date(e.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      return {
        id: `${exercise.id}-${e.sessionId}-${idx}`,
        date: e.date ? new Date(e.date).toISOString() : '',
        shortDate,
        weight: e.maxWeight,
        maxWeight: e.maxWeight,
        reps: e.totalReps,
        totalVolume: e.totalVolume,
        bestSetText: e.bestSetText,
        sessionIndex: idx + 1,
      };
    });

    const allTimePR = sortedEntries.reduce(
      (max, item) => Math.max(max, item.maxWeight),
      0
    );

    return {
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      muscleGroup: exercise.muscleGroup,
      latestWeight,
      allTimePR,
      weeklyDeltaKg,
      monthlyDeltaKg,
      history,
    } as unknown as ExerciseProgression;
  });
}

export default function HomePage() {
  const [data, setData] = useState<IronPulseData | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('summary');
  const [showWorkoutLog, setShowWorkoutLog] = useState<boolean>(false);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(
    null
  );

  useEffect(() => {
    setData(loadFitnessData());
  }, []);

  useEffect(() => {
    if (data) {
      saveFitnessData(data);
    }
  }, [data]);

  const sortedWeights = useMemo(() => {
    if (!data || !Array.isArray(data.weights)) return [];
    return [...data.weights].sort(
      (a, b) => parseTimestamp(a.date) - parseTimestamp(b.date)
    );
  }, [data]);

  const progressions = useMemo(
    () => (data ? computeProgressions(data) : []),
    [data]
  );

  if (!data) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center text-sm text-[#8E8E93]">
        Loading IronPulse...
      </div>
    );
  }

  const handleSaveSession = (session: WorkoutSession) => {
    setData((prev: IronPulseData | null) =>
      prev
        ? {
            ...prev,
            sessions: [
              ...(Array.isArray(prev.sessions) ? prev.sessions : []),
              session,
            ],
          }
        : prev
    );
    setShowWorkoutLog(false);
    setActiveTab('summary');
  };

  const handleAddTemplate = (template: WorkoutTemplate) => {
    setData((prev: IronPulseData | null) =>
      prev
        ? {
            ...prev,
            templates: [
              ...(Array.isArray(prev.templates) ? prev.templates : []),
              template,
            ],
          }
        : prev
    );
  };

  const handleAddExercise = (exercise: Exercise) => {
    setData((prev: IronPulseData | null) =>
      prev
        ? {
            ...prev,
            exercises: [
              ...(Array.isArray(prev.exercises) ? prev.exercises : []),
              exercise,
            ],
          }
        : prev
    );
  };

  const handleAddFood = (entry: FoodEntry) => {
    setData((prev: IronPulseData | null) =>
      prev
        ? {
            ...prev,
            foodEntries: [
              ...(Array.isArray(prev.foodEntries) ? prev.foodEntries : []),
              entry,
            ],
          }
        : prev
    );
  };

  const handleDeleteFood = (id: string) => {
    setData((prev: IronPulseData | null) =>
      prev
        ? {
            ...prev,
            foodEntries: (Array.isArray(prev.foodEntries)
              ? prev.foodEntries
              : []
            ).filter((item) => item.id !== id),
          }
        : prev
    );
  };

  const handleAddWeight = (entry: WeightEntry) => {
    setData((prev: IronPulseData | null) =>
      prev
        ? {
            ...prev,
            weights: [
              ...(Array.isArray(prev.weights) ? prev.weights : []),
              entry,
            ],
          }
        : prev
    );
  };

  const handleUpdateGoals = (goals: NutritionGoals) => {
    setData((prev: IronPulseData | null) =>
      prev ? { ...prev, goals } : prev
    );
  };

  const handleResetComplete = () => {
    setData(null);
    setSelectedExerciseId(null);
    setShowWorkoutLog(false);
  };

  const handleExportAllData = () => {
    const payload = {
      app: 'IronPulse',
      exportedAt: new Date().toISOString(),
      data,
    };
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ironpulse-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportAllData = (
    rawJson: string
  ): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const candidate =
        parsed && typeof parsed.data === 'object' && parsed.data !== null
          ? (parsed.data as Record<string, unknown>)
          : parsed;

      if (!candidate || typeof candidate !== 'object') {
        return { ok: false, message: 'Invalid backup JSON structure.' };
      }

      const nextData = {
        ...data,
        ...candidate,
        sessions: Array.isArray(candidate.sessions)
          ? candidate.sessions
          : data.sessions,
        exercises: Array.isArray(candidate.exercises)
          ? candidate.exercises
          : data.exercises,
        templates: Array.isArray(candidate.templates)
          ? candidate.templates
          : data.templates,
        foodEntries: Array.isArray(candidate.foodEntries)
          ? candidate.foodEntries
          : data.foodEntries,
        weights: Array.isArray(candidate.weights)
          ? candidate.weights
          : data.weights,
        goals:
          candidate.goals && typeof candidate.goals === 'object'
            ? { ...data.goals, ...candidate.goals }
            : data.goals,
      } as IronPulseData;

      setData(nextData);
      saveFitnessData(nextData);
      return { ok: true, message: 'Restored all data from backup JSON.' };
    } catch {
      return { ok: false, message: 'Could not parse JSON file.' };
    }
  };

  const tabs: { key: TabKey; label: string; icon: typeof LayoutGrid }[] = [
    { key: 'summary', label: 'Summary', icon: LayoutGrid },
    { key: 'workout', label: 'Workout', icon: Dumbbell },
    { key: 'fuel', label: 'Fuel & Wt', icon: UtensilsCrossed },
    { key: 'exercises', label: 'Exercises', icon: TrendingUp },
  ];

  const SummaryComponent = SummaryView as unknown as React.ComponentType<
    Record<string, unknown>
  >;
  const WorkoutComponent = WorkoutLoggerView as unknown as React.ComponentType<
    Record<string, unknown>
  >;
  const FuelComponent = NutritionAndWeightView as unknown as React.ComponentType<
    Record<string, unknown>
  >;
  const HistoryLogComponent =
    WorkoutHistoryLog as unknown as React.ComponentType<
      Record<string, unknown>
    >;

  return (
    <main className="min-h-screen bg-black text-white">
      <div
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 112px)' }}
        className="max-w-md mx-auto px-4 pt-2 space-y-6"
      >
        {activeTab === 'summary' && showWorkoutLog && (
          <HistoryLogComponent
            sessions={data.sessions ?? []}
            exercises={data.exercises ?? []}
            onBack={() => setShowWorkoutLog(false)}
            onExportData={handleExportAllData}
            onImportData={handleImportAllData}
          />
        )}

        {activeTab === 'summary' && !showWorkoutLog && (
          <SummaryComponent
            progressions={progressions}
            sessions={data.sessions ?? []}
            foodEntries={data.foodEntries ?? []}
            goals={data.goals}
            weights={sortedWeights}
            onSelectExercise={(id: string) => {
              setSelectedExerciseId(id);
              setActiveTab('exercises');
            }}
            onOpenNutrition={() => {
              setShowWorkoutLog(false);
              setActiveTab('fuel');
            }}
            onOpenWorkoutLog={() => setShowWorkoutLog(true)}
            onExportData={handleExportAllData}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutComponent
            exercises={data.exercises ?? []}
            templates={data.templates ?? []}
            sessions={data.sessions ?? []}
            onSaveSession={handleSaveSession}
            onAddTemplate={handleAddTemplate}
            onAddExercise={handleAddExercise}
          />
        )}

        {activeTab === 'fuel' && (
          <FuelComponent
            foodEntries={data.foodEntries ?? []}
            goals={data.goals}
            weights={sortedWeights}
            onAddFood={handleAddFood}
            onDeleteFood={handleDeleteFood}
            onAddWeight={handleAddWeight}
            onUpdateGoals={handleUpdateGoals}
          />
        )}

        {activeTab === 'exercises' && (
          <ExerciseAnalyticsView
            progressions={progressions}
            selectedExerciseId={selectedExerciseId}
            onSelectExercise={setSelectedExerciseId}
            onAddExercise={handleAddExercise}
          />
        )}

        <ResetCacheSetting onResetComplete={handleResetComplete} />
      </div>

      {/* Floating Pill Bottom Tab Bar */}
      <nav
        aria-label="Primary Navigation"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 14px)' }}
        className="fixed left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-md rounded-full bg-[#161618]/95 backdrop-blur-xl border border-white/10 p-1.5 shadow-2xl"
      >
        <div className="grid grid-cols-4 items-center gap-1">
          {tabs.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setShowWorkoutLog(false);
                  setActiveTab(key);
                }}
                className={`flex flex-col items-center justify-center py-2 px-2 rounded-full gap-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#2A2A2E] text-[#FA114F]'
                    : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                <Icon
                  className="w-5 h-5"
                  strokeWidth={active ? 2.4 : 2}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </main>
  );
}