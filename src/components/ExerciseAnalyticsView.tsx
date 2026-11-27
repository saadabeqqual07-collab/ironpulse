'use client';

import { useEffect, useMemo, useState } from 'react';
import { Exercise, ExerciseProgression, MuscleGroup } from '@/types/fitness';
import { DeltaBadge } from './DeltaBadge';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Plus, TrendingUp, X } from 'lucide-react';

interface HistoryPoint {
  id?: string;
  date?: string;
  shortDate?: string;
  weight?: number;
  maxWeight?: number;
  reps?: number;
  totalVolume?: number;
  bestSetText?: string;
}

interface ExerciseAnalyticsViewProps {
  progressions: ExerciseProgression[];
  selectedExerciseId?: string | null;
  onSelectExercise?: (id: string) => void;
  onAddExercise?: (exercise: Exercise) => void;
}

const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
];

function getWeeklyDelta(item: ExerciseProgression): number {
  const raw = item as unknown as Record<string, unknown>;
  return Number(raw.weeklyDeltaKg ?? raw.weeklyDelta ?? raw.deltaKg ?? 0) || 0;
}

function getMonthlyDelta(item: ExerciseProgression): number {
  const raw = item as unknown as Record<string, unknown>;
  return Number(raw.monthlyDeltaKg ?? raw.monthlyDelta ?? 0) || 0;
}

function getAllTimePR(item: ExerciseProgression, history: HistoryPoint[]): number {
  const raw = item as unknown as Record<string, unknown>;
  const explicitPR = Number(raw.allTimePR ?? raw.prWeight ?? 0);
  if (explicitPR > 0) return explicitPR;

  let maxVal = 0;
  for (const h of history) {
    const w = Number(h.maxWeight ?? h.weight ?? 0) || 0;
    if (w > maxVal) maxVal = w;
  }
  return maxVal;
}

export function ExerciseAnalyticsView({
  progressions,
  selectedExerciseId,
  onSelectExercise,
  onAddExercise,
}: ExerciseAnalyticsViewProps) {
  const safeProgressions = Array.isArray(progressions) ? progressions : [];

  const [internalSelectedId, setInternalSelectedId] = useState<string>(
    selectedExerciseId ?? safeProgressions[0]?.exerciseId ?? ''
  );

  // Add new exercise state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>('Chest');

  useEffect(() => {
    if (selectedExerciseId) {
      setInternalSelectedId(selectedExerciseId);
    } else if (!internalSelectedId && safeProgressions[0]?.exerciseId) {
      setInternalSelectedId(safeProgressions[0].exerciseId);
    }
  }, [selectedExerciseId, internalSelectedId, safeProgressions]);

  const activeId = selectedExerciseId ?? internalSelectedId;

  const selectedProg = useMemo(() => {
    return (
      safeProgressions.find((p) => p.exerciseId === activeId) ??
      safeProgressions[0] ??
      null
    );
  }, [safeProgressions, activeId]);

  const handleSelect = (id: string) => {
    setInternalSelectedId(id);
    onSelectExercise?.(id);
  };

  const handleCreateExercise = () => {
    const trimmed = newName.trim();
    if (!trimmed || !onAddExercise) return;

    const created: Exercise = {
      id: `ex-${Date.now()}`,
      name: trimmed,
      muscleGroup: newMuscle,
    };

    onAddExercise(created);
    setInternalSelectedId(created.id);
    onSelectExercise?.(created.id);
    setNewName('');
    setShowAddForm(false);
  };

  const renderAddExerciseCard = () => {
    if (!onAddExercise) return null;

    if (!showAddForm) {
      return (
        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="px-3.5 py-2 rounded-xl bg-[#1C1C1E] border border-[#2C2C2E] hover:border-[#A4FF00]/60 text-xs font-bold text-[#A4FF00] flex items-center gap-1.5 active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          <span>New Exercise</span>
        </button>
      );
    }

    return null;
  };

  const renderAddExerciseForm = () => {
    if (!onAddExercise || !showAddForm) return null;

    return (
      <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Add New Exercise</h3>
          <button
            type="button"
            onClick={() => {
              setShowAddForm(false);
              setNewName('');
            }}
            className="text-[#8E8E93] p-1"
            aria-label="Close new exercise form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleCreateExercise();
          }}
          placeholder="Exercise name (e.g., Incline Dumbbell Row)"
          className="w-full bg-[#2C2C2E] rounded-xl px-3.5 py-2.5 text-base text-white placeholder-[#8E8E93] outline-none focus:ring-1 focus:ring-[#A4FF00]"
        />

        <div className="flex items-center gap-2">
          <select
            value={newMuscle}
            onChange={(e) => setNewMuscle(e.target.value as MuscleGroup)}
            className="flex-1 bg-[#2C2C2E] rounded-xl px-3 py-2.5 text-sm text-white outline-none"
          >
            {MUSCLE_GROUPS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCreateExercise}
            disabled={!newName.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#A4FF00] text-black font-bold text-sm disabled:opacity-40 active:scale-95 transition"
          >
            Save
          </button>
        </div>
      </div>
    );
  };

  if (!selectedProg) {
    return (
      <div className="space-y-5 pb-28">
        <div className="pt-2 flex items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A4FF00]">
              Progression
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-white mt-0.5">
              Exercises
            </h1>
          </div>
          {renderAddExerciseCard()}
        </div>

        {renderAddExerciseForm()}

        <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-6 text-center text-sm text-[#8E8E93]">
          No exercise progression data yet. Tap <strong>New Exercise</strong> or log
          a workout to start tracking your lifts.
        </div>
      </div>
    );
  }

  const rawHistory = Array.isArray(
    (selectedProg as unknown as { history?: unknown }).history
  )
    ? ((selectedProg as unknown as { history: HistoryPoint[] }).history ?? [])
    : [];

  const normalizedHistory = rawHistory.map((h, idx) => {
    const weightVal = Number(h.maxWeight ?? h.weight ?? 0) || 0;
    const repsVal = Number(h.reps ?? 0) || 0;
    const volumeVal =
      h.totalVolume !== undefined && !Number.isNaN(Number(h.totalVolume))
        ? Number(h.totalVolume)
        : weightVal * repsVal;
    const shortDateVal =
      typeof h.shortDate === 'string' && h.shortDate.trim()
        ? h.shortDate
        : typeof h.date === 'string' && h.date.trim()
        ? new Date(h.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })
        : `Session ${idx + 1}`;

    return {
      id: h.id ?? `${selectedProg.exerciseId}-hist-${idx}`,
      shortDate: shortDateVal,
      weight: weightVal,
      reps: repsVal,
      totalVolume: volumeVal,
      bestSetText:
        typeof h.bestSetText === 'string' && h.bestSetText.trim()
          ? h.bestSetText
          : `${weightVal} kg`,
    };
  });

  const weeklyDelta = getWeeklyDelta(selectedProg);
  const monthlyDelta = getMonthlyDelta(selectedProg);
  const allTimePR = getAllTimePR(selectedProg, rawHistory);

  const DeltaBadgeComp = DeltaBadge as unknown as React.ComponentType<
    Record<string, unknown>
  >;

  return (
    <div className="space-y-5 pb-28">
      {/* Header */}
      <div className="pt-2 flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A4FF00]">
            Progression
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white mt-0.5">
            Exercises
          </h1>
        </div>
        {renderAddExerciseCard()}
      </div>

      {renderAddExerciseForm()}

      {/* Exercise Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {safeProgressions.map((prog) => {
          const isActive = prog.exerciseId === selectedProg.exerciseId;
          return (
            <button
              key={prog.exerciseId}
              type="button"
              onClick={() => handleSelect(prog.exerciseId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                isActive
                  ? 'bg-[#A4FF00] text-black'
                  : 'bg-[#1C1C1E] text-[#8E8E93] border border-[#2C2C2E]'
              }`}
            >
              {prog.exerciseName}
            </button>
          );
        })}
      </div>

      {/* PR & Deltas Card */}
      <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              {selectedProg.muscleGroup || 'Lift'}
            </span>
            <h2 className="text-xl font-bold text-white mt-0.5">
              {selectedProg.exerciseName}
            </h2>
          </div>

          <div className="text-right tabular-nums">
            <div className="inline-flex items-center gap-1 text-xs font-bold text-[#A4FF00]">
              <Award className="w-4 h-4" />
              <span>PR: {allTimePR} kg</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#141416] border border-[#2C2C2E] rounded-xl p-3 space-y-1">
            <span className="text-[11px] text-[#8E8E93] block">
              Weekly Change
            </span>
            <DeltaBadgeComp value={weeklyDelta} unit="kg" />
          </div>
          <div className="bg-[#141416] border border-[#2C2C2E] rounded-xl p-3 space-y-1">
            <span className="text-[11px] text-[#8E8E93] block">
              Monthly Change
            </span>
            <DeltaBadgeComp value={monthlyDelta} unit="kg" />
          </div>
        </div>

        {/* Top Weight Chart */}
        {normalizedHistory.length > 0 ? (
          <div className="h-48 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={normalizedHistory}
                margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#2C2C2E"
                  vertical={false}
                />
                <XAxis
                  dataKey="shortDate"
                  stroke="#8E8E93"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#8E8E93"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1C1C1E',
                    border: '1px solid #3A3A3C',
                    borderRadius: '12px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name="Top Weight (kg)"
                  stroke="#A4FF00"
                  strokeWidth={3}
                  dot={{ r: 3.5, fill: '#A4FF00' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="bg-[#141416] border border-[#2C2C2E] rounded-xl p-4 text-center text-xs text-[#8E8E93]">
            No logged sets for this exercise yet.
          </div>
        )}
      </div>

      {/* Session History List */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 px-1">
          <TrendingUp className="w-4 h-4 text-[#00D4FF]" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#8E8E93]">
            Session History
          </h3>
        </div>

        {normalizedHistory.length === 0 ? (
          <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-5 text-center text-xs text-[#8E8E93]">
            Finish a workout containing {selectedProg.exerciseName} to see
            session volume and top weight here.
          </div>
        ) : (
          <div className="space-y-2">
            {[...normalizedHistory].reverse().map((h) => (
              <div
                key={h.id}
                className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-3.5 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {h.shortDate}
                  </p>
                  <p className="text-xs text-[#8E8E93] tabular-nums">
                    Volume: {(Number(h.totalVolume) || 0).toLocaleString()} kg
                  </p>
                </div>

                <div className="text-right tabular-nums">
                  <p className="text-sm font-bold text-[#A4FF00]">
                    {h.bestSetText}
                  </p>
                  <p className="text-xs text-[#8E8E93]">
                    {h.weight} kg top
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}