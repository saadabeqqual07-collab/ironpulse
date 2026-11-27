'use client';

import { useEffect, useState } from 'react';
import { getPreviousExerciseSets } from '@/lib/progression';
import {
  Exercise,
  LoggedExercise,
  MuscleGroup,
  WorkoutSession,
  WorkoutTemplate,
} from '@/types/fitness';
import { Check, Dumbbell, Play, Plus, Timer, Trash2, X } from 'lucide-react';

interface WorkoutLoggerViewProps {
  exercises: Exercise[];
  templates: WorkoutTemplate[];
  sessions: WorkoutSession[];
  onSaveSession: (session: WorkoutSession) => void;
  onAddTemplate: (template: WorkoutTemplate) => void;
  onAddExercise: (exercise: Exercise) => void;
}

function formatElapsedTime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function WorkoutLoggerView({
  exercises,
  templates,
  sessions,
  onSaveSession,
  onAddTemplate,
  onAddExercise,
}: WorkoutLoggerViewProps) {
  const [activeWorkout, setActiveWorkout] = useState<{
    templateId?: string;
    name: string;
    startTime: number;
    exercises: LoggedExercise[];
  } | null>(null);

  // Elapsed workout timer (seconds)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Rest Timer state (seconds)
  const [restSeconds, setRestSeconds] = useState<number>(0);

  // Modal states for creating custom routine or exercise
  const [showNewTemplate, setShowNewTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [selectedExIds, setSelectedExIds] = useState<string[]>([]);
  const [showAddExPicker, setShowAddExPicker] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('Chest');

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSeconds(0);
      return;
    }

    setElapsedSeconds(
      Math.max(0, Math.floor((Date.now() - activeWorkout.startTime) / 1000))
    );

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [activeWorkout]);

  useEffect(() => {
    if (restSeconds <= 0) return;
    const interval = setInterval(() => {
      setRestSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [restSeconds]);

  const startFromTemplate = (template: WorkoutTemplate) => {
    const safeExercises = Array.isArray(template.exerciseIds)
      ? template.exerciseIds
      : [];
    const initialExercises: LoggedExercise[] = safeExercises.map((exId) => {
      const prevSets = getPreviousExerciseSets(exId, sessions);
      const count = Math.max(prevSets.length, 3);
      return {
        exerciseId: exId,
        sets: Array.from({ length: count }).map((_, idx) => ({
          id: `${exId}-${Date.now()}-${idx}`,
          weight: prevSets[idx]?.weight ?? 0,
          reps: prevSets[idx]?.reps ?? 8,
          completed: false,
        })),
      };
    });

    const now = Date.now();
    setElapsedSeconds(0);
    setRestSeconds(0);
    setActiveWorkout({
      templateId: template.id,
      name: template.name,
      startTime: now,
      exercises: initialExercises,
    });
  };

  const startEmptyWorkout = () => {
    const now = Date.now();
    setElapsedSeconds(0);
    setRestSeconds(0);
    setActiveWorkout({
      name: 'Custom Workout',
      startTime: now,
      exercises: [],
    });
  };

  const updateSet = (
    exIndex: number,
    setIndex: number,
    field: 'weight' | 'reps' | 'completed',
    value: number | boolean
  ) => {
    if (!activeWorkout) return;
    const updated = [...activeWorkout.exercises];
    const targetSet = { ...updated[exIndex].sets[setIndex], [field]: value };
    updated[exIndex].sets[setIndex] = targetSet;
    setActiveWorkout({ ...activeWorkout, exercises: updated });

    if (field === 'completed' && value === true) {
      setRestSeconds(90); // Auto-start 90s rest timer
    }
  };

  const addSetToExercise = (exIndex: number) => {
    if (!activeWorkout) return;
    const updated = activeWorkout.exercises.map((ex, idx) => {
      if (idx !== exIndex) return ex;
      const lastSet = ex.sets[ex.sets.length - 1];
      return {
        ...ex,
        sets: [
          ...ex.sets,
          {
            id: `set-${Date.now()}-${ex.sets.length}`,
            weight: lastSet?.weight ?? 0,
            reps: lastSet?.reps ?? 8,
            completed: false,
          },
        ],
      };
    });
    setActiveWorkout({ ...activeWorkout, exercises: updated });
  };

  const removeSetFromExercise = (exIndex: number, setIndex: number) => {
    if (!activeWorkout || setIndex < 0) return;
    const updated = activeWorkout.exercises.map((ex, idx) => {
      if (idx !== exIndex) return ex;
      return {
        ...ex,
        sets: ex.sets.filter((_, sIdx) => sIdx !== setIndex),
      };
    });
    setActiveWorkout({ ...activeWorkout, exercises: updated });
  };

  const addExerciseToActive = (exerciseId: string) => {
    if (!activeWorkout) return;
    const prevSets = getPreviousExerciseSets(exerciseId, sessions);
    const updated = [
      ...activeWorkout.exercises,
      {
        exerciseId,
        sets: [
          {
            id: `set-${Date.now()}-0`,
            weight: prevSets[0]?.weight ?? 0,
            reps: prevSets[0]?.reps ?? 8,
            completed: false,
          },
        ],
      },
    ];
    setActiveWorkout({ ...activeWorkout, exercises: updated });
    setShowAddExPicker(false);
  };

  const finishWorkout = () => {
    if (!activeWorkout) return;
    const cleanedExercises = activeWorkout.exercises
      .map((ex) => ({
        ...ex,
        sets: ex.sets.filter((s) => s.completed || (s.weight > 0 && s.reps > 0)),
      }))
      .filter((ex) => ex.sets.length > 0);

    if (cleanedExercises.length > 0) {
      const durationMinutes = Math.max(
        1,
        Math.round(elapsedSeconds / 60) ||
          Math.round((Date.now() - activeWorkout.startTime) / 60000)
      );
      onSaveSession({
        id: `session-${Date.now()}`,
        templateId: activeWorkout.templateId,
        name: activeWorkout.name,
        date: new Date().toISOString(),
        durationMinutes,
        exercises: cleanedExercises,
      });
    }
    setActiveWorkout(null);
    setElapsedSeconds(0);
    setRestSeconds(0);
  };

  const handleCreateTemplate = () => {
    if (!newTemplateName.trim() || selectedExIds.length === 0) return;
    onAddTemplate({
      id: `tpl-${Date.now()}`,
      name: newTemplateName.trim(),
      exerciseIds: selectedExIds,
    });
    setNewTemplateName('');
    setSelectedExIds([]);
    setShowNewTemplate(false);
  };

  const handleCreateCustomExercise = () => {
    if (!newExName.trim()) return;
    const newEx: Exercise = {
      id: `ex-${Date.now()}`,
      name: newExName.trim(),
      muscleGroup: newExMuscle,
    };
    onAddExercise(newEx);
    setNewExName('');
    if (activeWorkout) {
      addExerciseToActive(newEx.id);
    } else {
      setSelectedExIds((prev) => [...prev, newEx.id]);
    }
  };

  const safeExercises = Array.isArray(exercises) ? exercises : [];
  const safeTemplates = Array.isArray(templates) ? templates : [];

  // ACTIVE WORKOUT SCREEN
  if (activeWorkout) {
    return (
      <div className="space-y-5 pb-32">
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 bg-black/90 backdrop-blur-md py-3 border-b border-[#2C2C2E] flex items-center justify-between">
          <div>
            <input
              value={activeWorkout.name}
              onChange={(e) =>
                setActiveWorkout({ ...activeWorkout, name: e.target.value })
              }
              className="bg-transparent text-xl font-bold text-white focus:outline-none"
            />
            <div className="flex items-center gap-2 text-xs font-medium mt-0.5 tabular-nums">
              <span className="text-[#00D4FF] font-bold">
                {formatElapsedTime(elapsedSeconds)}
              </span>
              <span className="text-[#8E8E93]">•</span>
              <span className="text-[#A4FF00]">Beat last week</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveWorkout(null);
                setElapsedSeconds(0);
                setRestSeconds(0);
              }}
              className="p-2 rounded-xl bg-[#1C1C1E] text-[#8E8E93]"
            >
              <X className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={finishWorkout}
              className="px-4 py-2 rounded-xl bg-[#A4FF00] text-black font-bold text-sm active:scale-95 transition"
            >
              Finish
            </button>
          </div>
        </div>

        {/* Rest Timer Banner */}
        {restSeconds > 0 && (
          <div className="bg-[#1C1C1E] border border-[#00D4FF]/40 rounded-2xl p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Timer className="w-5 h-5 text-[#00D4FF]" />
              <div>
                <p className="text-xs text-[#8E8E93]">Rest Timer</p>
                <p className="text-lg font-bold text-white tabular-nums">
                  {Math.floor(restSeconds / 60)}:
                  {(restSeconds % 60).toString().padStart(2, '0')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRestSeconds((s) => s + 30)}
                className="px-2.5 py-1.5 rounded-lg bg-[#2C2C2E] text-xs font-semibold text-white"
              >
                +30s
              </button>
              <button
                type="button"
                onClick={() => setRestSeconds(0)}
                className="px-2.5 py-1.5 rounded-lg bg-[#FA114F]/20 text-xs font-semibold text-[#FA114F]"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {/* Logged Exercises */}
        <div className="space-y-4">
          {activeWorkout.exercises.map((loggedEx, exIdx) => {
            const exMeta = safeExercises.find((e) => e.id === loggedEx.exerciseId);
            const prevSets = getPreviousExerciseSets(
              loggedEx.exerciseId,
              sessions
            );

            return (
              <div
                key={`${loggedEx.exerciseId}-${exIdx}`}
                className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-white text-base">
                      {exMeta?.name ?? 'Exercise'}
                    </h3>
                    {prevSets[0] && (
                      <p className="text-xs text-[#8E8E93] tabular-nums">
                        Last best: {Math.max(...prevSets.map((s) => s.weight))} kg
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const filtered = activeWorkout.exercises.filter(
                        (_, i) => i !== exIdx
                      );
                      setActiveWorkout({
                        ...activeWorkout,
                        exercises: filtered,
                      });
                    }}
                    className="text-[#8E8E93] p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Column Headers */}
                <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold uppercase text-[#8E8E93] px-1">
                  <div className="col-span-2">Set</div>
                  <div className="col-span-3">Prev</div>
                  <div className="col-span-3">kg</div>
                  <div className="col-span-2">Reps</div>
                  <div className="col-span-2 text-right">Done</div>
                </div>

                {/* Set Rows */}
                {loggedEx.sets.map((set, setIdx) => {
                  const prev = prevSets[setIdx];
                  const isPRWeight = prev && set.weight > prev.weight;

                  return (
                    <div
                      key={set.id}
                      className={`grid grid-cols-12 gap-2 items-center p-1.5 rounded-xl transition ${
                        set.completed ? 'bg-[#A4FF00]/10' : 'bg-black/40'
                      }`}
                    >
                      <div className="col-span-2 text-sm font-bold text-[#8E8E93] pl-1 tabular-nums">
                        {setIdx + 1}
                      </div>
                      <div className="col-span-3 text-xs text-[#8E8E93] tabular-nums">
                        {prev ? `${prev.weight}×${prev.reps}` : '—'}
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          value={set.weight || ''}
                          placeholder="0"
                          onChange={(e) =>
                            updateSet(
                              exIdx,
                              setIdx,
                              'weight',
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className={`w-full bg-[#2C2C2E] rounded-lg px-2 py-2 text-center text-base font-bold tabular-nums focus:outline-none focus:ring-1 focus:ring-[#A4FF00] ${
                            isPRWeight ? 'text-[#A4FF00]' : 'text-white'
                          }`}
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          inputMode="numeric"
                          value={set.reps || ''}
                          placeholder="0"
                          onChange={(e) =>
                            updateSet(
                              exIdx,
                              setIdx,
                              'reps',
                              parseInt(e.target.value, 10) || 0
                            )
                          }
                          className="w-full bg-[#2C2C2E] rounded-lg px-1 py-2 text-center text-base font-bold text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-[#A4FF00]"
                        />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            updateSet(exIdx, setIdx, 'completed', !set.completed)
                          }
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                            set.completed
                              ? 'bg-[#A4FF00] text-black'
                              : 'bg-[#2C2C2E] text-[#8E8E93]'
                          }`}
                        >
                          <Check className="w-5 h-5 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => addSetToExercise(exIdx)}
                    className="w-full py-2 rounded-xl bg-[#2C2C2E]/70 hover:bg-[#2C2C2E] text-xs font-semibold text-white flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#A4FF00]" /> Add Set
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      removeSetFromExercise(exIdx, loggedEx.sets.length - 1)
                    }
                    disabled={loggedEx.sets.length === 0}
                    className="w-full py-2 rounded-xl bg-[#2C2C2E]/70 hover:bg-[#FA114F]/15 text-xs font-semibold text-[#FA114F] disabled:opacity-35 flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Set
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Exercise Button */}
        <button
          type="button"
          onClick={() => setShowAddExPicker(true)}
          className="w-full py-3.5 rounded-2xl bg-[#1C1C1E] border border-dashed border-[#3A3A3C] text-sm font-semibold text-[#00D4FF] flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Exercise
        </button>

        {/* Exercise Picker Modal */}
        {showAddExPicker && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm p-4 flex flex-col justify-end">
            <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-3xl p-5 max-h-[80vh] overflow-y-auto space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">
                  Select or Create Exercise
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddExPicker(false)}
                  className="text-[#8E8E93]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Create Exercise */}
              <div className="flex gap-2">
                <input
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  placeholder="New exercise name..."
                  className="flex-1 bg-[#2C2C2E] rounded-xl px-3 py-2.5 text-base text-white placeholder-[#8E8E93]"
                />
                <select
                  value={newExMuscle}
                  onChange={(e) =>
                    setNewExMuscle(e.target.value as MuscleGroup)
                  }
                  className="bg-[#2C2C2E] rounded-xl px-2.5 py-2.5 text-sm text-white"
                >
                  {(
                    [
                      'Chest',
                      'Back',
                      'Legs',
                      'Shoulders',
                      'Arms',
                      'Core',
                    ] as MuscleGroup[]
                  ).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleCreateCustomExercise}
                  className="px-3.5 rounded-xl bg-[#A4FF00] text-black font-bold text-sm"
                >
                  Add
                </button>
              </div>

              <div className="divide-y divide-[#2C2C2E]">
                {safeExercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => addExerciseToActive(ex.id)}
                    className="w-full py-3 flex items-center justify-between text-left"
                  >
                    <span className="text-white font-medium">{ex.name}</span>
                    <span className="text-xs text-[#8E8E93]">{ex.muscleGroup}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ROUTINE TEMPLATES SCREEN
  return (
    <div className="space-y-6 pb-28">
      <div className="pt-2 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FA114F]">
            Training Split
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white mt-0.5">
            Workouts
          </h1>
        </div>
        <button
          type="button"
          onClick={startEmptyWorkout}
          className="px-3.5 py-2 rounded-xl bg-[#FA114F] text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
        >
          <Plus className="w-4 h-4" /> Quick Start
        </button>
      </div>

      {/* Templates List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Your Routines</h2>
          <button
            type="button"
            onClick={() => setShowNewTemplate(!showNewTemplate)}
            className="text-xs font-semibold text-[#00D4FF]"
          >
            + New Routine
          </button>
        </div>

        {showNewTemplate && (
          <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3">
            <input
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
              placeholder="Routine name (e.g., Push Day)"
              className="w-full bg-[#2C2C2E] rounded-xl px-3.5 py-2.5 text-base text-white placeholder-[#8E8E93]"
            />
            <div className="max-h-40 overflow-y-auto space-y-1.5">
              {safeExercises.map((ex) => {
                const checked = selectedExIds.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() =>
                      setSelectedExIds((prev) =>
                        checked
                          ? prev.filter((id) => id !== ex.id)
                          : [...prev, ex.id]
                      )
                    }
                    className={`w-full px-3 py-2 rounded-xl text-left text-sm flex items-center justify-between ${
                      checked
                        ? 'bg-[#A4FF00]/20 text-[#A4FF00]'
                        : 'bg-[#2C2C2E]/50 text-white'
                    }`}
                  >
                    <span>{ex.name}</span>
                    {checked && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleCreateTemplate}
              className="w-full py-2.5 rounded-xl bg-[#A4FF00] text-black font-bold text-sm"
            >
              Save Routine
            </button>
          </div>
        )}

        {safeTemplates.map((tpl) => {
          const tplExIds = Array.isArray(tpl.exerciseIds) ? tpl.exerciseIds : [];
          const exNames = tplExIds
            .map((id) => safeExercises.find((e) => e.id === id)?.name)
            .filter(Boolean)
            .join(', ');

          return (
            <div
              key={tpl.id}
              className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FA114F]/15 flex items-center justify-center text-[#FA114F]">
                    <Dumbbell className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">{tpl.name}</h3>
                    <p className="text-xs text-[#8E8E93] line-clamp-1 mt-0.5">
                      {exNames}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => startFromTemplate(tpl)}
                className="w-full py-2.5 rounded-xl bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <Play className="w-4 h-4 fill-current text-[#A4FF00]" />
                Start {tpl.name}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}