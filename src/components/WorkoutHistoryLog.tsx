'use client';

import { useMemo, useRef, useState } from 'react';
import { Exercise, WorkoutSession } from '@/types/fitness';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Dumbbell,
  Flame,
  StickyNote,
  Upload,
} from 'lucide-react';

interface WorkoutHistoryLogProps {
  sessions: WorkoutSession[];
  exercises: Exercise[];
  onBack?: () => void;
  onExportData?: () => void;
  onImportData?: (rawJson: string) => { ok: boolean; message: string };
}

function parseValidDate(dateStr: string | undefined): Date {
  if (typeof dateStr === 'string' && dateStr.trim()) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date();
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMondayOfWeek(date: Date): Date {
  const localMidnight = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  const dayOfWeek = localMidnight.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return new Date(
    localMidnight.getFullYear(),
    localMidnight.getMonth(),
    localMidnight.getDate() + diffToMonday
  );
}

function getSessionStats(session: WorkoutSession): {
  totalSets: number;
  totalVolumeKg: number;
} {
  let totalSets = 0;
  let totalVolumeKg = 0;

  const exList = Array.isArray(session.exercises) ? session.exercises : [];
  for (const ex of exList) {
    const sets = Array.isArray(ex.sets) ? ex.sets : [];
    for (const s of sets) {
      totalSets += 1;
      const weight = Number(s.weight) || 0;
      const reps = Number(s.reps) || 0;
      totalVolumeKg += weight * reps;
    }
  }

  return { totalSets, totalVolumeKg };
}

export function WorkoutHistoryLog({
  sessions,
  exercises,
  onBack,
  onExportData,
  onImportData,
}: WorkoutHistoryLogProps) {
  const [selectedRoutine, setSelectedRoutine] = useState<string>('ALL');
  const [backupNotice, setBackupNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const safeExercises = Array.isArray(exercises) ? exercises : [];

  const sortedSessions = useMemo(() => {
    return [...safeSessions].sort(
      (a, b) =>
        parseValidDate(b.date).getTime() - parseValidDate(a.date).getTime()
    );
  }, [safeSessions]);

  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(
    sortedSessions[0]?.id ?? null
  );

  const exerciseById = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of safeExercises) {
      if (ex && typeof ex.id === 'string') {
        map.set(ex.id, ex);
      }
    }
    return map;
  }, [safeExercises]);

  const routineFilters = useMemo(() => {
    const uniqueNames = Array.from(
      new Set(
        sortedSessions
          .map((s) => (typeof s.name === 'string' ? s.name.trim() : ''))
          .filter(Boolean)
      )
    );
    return ['ALL', ...uniqueNames];
  }, [sortedSessions]);

  const filteredSessions = useMemo(() => {
    if (selectedRoutine === 'ALL') return sortedSessions;
    return sortedSessions.filter(
      (s) =>
        (typeof s.name === 'string' ? s.name.trim().toLowerCase() : '') ===
        selectedRoutine.toLowerCase()
    );
  }, [sortedSessions, selectedRoutine]);

  const weeklyGroups = useMemo(() => {
    const weeks: {
      weekKey: string;
      weekStartMs: number;
      weekLabel: string;
      sessionCount: number;
      setCount: number;
      volumeKg: number;
      days: {
        dayKey: string;
        dayLabel: string;
        sessions: WorkoutSession[];
      }[];
    }[] = [];

    for (const session of filteredSessions) {
      const sessionDate = parseValidDate(session.date);
      const monday = getMondayOfWeek(sessionDate);
      const sunday = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + 6
      );
      const weekKey = toLocalDateKey(monday);

      let week = weeks.find((w) => w.weekKey === weekKey);
      if (!week) {
        const days = Array.from({ length: 7 }, (_, offset) => {
          const d = new Date(
            monday.getFullYear(),
            monday.getMonth(),
            monday.getDate() + offset
          );
          return {
            dayKey: toLocalDateKey(d),
            dayLabel: d.toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            }),
            sessions: [] as WorkoutSession[],
          };
        });

        week = {
          weekKey,
          weekStartMs: monday.getTime(),
          weekLabel: `${monday.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })} – ${sunday.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          })}`,
          sessionCount: 0,
          setCount: 0,
          volumeKg: 0,
          days,
        };
        weeks.push(week);
      }

      const sessionDayKey = toLocalDateKey(sessionDate);
      const matchingDay = week.days.find((day) => day.dayKey === sessionDayKey);
      if (matchingDay) {
        matchingDay.sessions.push(session);
      } else {
        week.days[0].sessions.push(session);
      }

      const stats = getSessionStats(session);
      week.sessionCount += 1;
      week.setCount += stats.totalSets;
      week.volumeKg += stats.totalVolumeKg;
    }

    return weeks.sort((a, b) => b.weekStartMs - a.weekStartMs);
  }, [filteredSessions]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportData) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportData(text);
      setBackupNotice({
        type: result.ok ? 'ok' : 'err',
        text: result.message,
      });
    };
    reader.onerror = () => {
      setBackupNotice({
        type: 'err',
        text: 'Could not read the selected file.',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 pb-28">
      {/* Top Bar */}
      <div className="pt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl bg-[#1C1C1E] border border-[#2C2C2E] text-white active:scale-95 transition"
              aria-label="Back to Summary"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#00D4FF]">
              Weekly &amp; Daily
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Workout Log
            </h1>
          </div>
        </div>
      </div>

      {/* Extract / Backup All App Data */}
      {(onExportData || onImportData) && (
        <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#8E8E93]">
              App Data Backup (JSON)
            </p>
            <p className="text-xs text-[#AEAEB2] mt-0.5">
              Export all workouts, routines, food logs, body weight, and goals
              to keep safe or load on iPhone.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {onExportData && (
              <button
                type="button"
                onClick={() => {
                  onExportData();
                  setBackupNotice({
                    type: 'ok',
                    text: 'Exported all app data to JSON.',
                  });
                }}
                className="py-2.5 px-3 rounded-xl bg-[#A4FF00] text-black font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
              >
                <Download className="w-4 h-4" />
                <span>Export All Data</span>
              </button>
            )}

            {onImportData && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-2.5 px-3 rounded-xl bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.99] transition"
                >
                  <Upload className="w-4 h-4 text-[#00D4FF]" />
                  <span>Import JSON</span>
                </button>
              </>
            )}
          </div>

          {backupNotice && (
            <p
              className={`text-xs font-medium ${
                backupNotice.type === 'ok'
                  ? 'text-[#A4FF00]'
                  : 'text-[#FA114F]'
              }`}
            >
              {backupNotice.text}
            </p>
          )}
        </div>
      )}

      {/* Routine Filter Pills */}
      {routineFilters.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {routineFilters.map((routine) => {
            const isSelected = selectedRoutine === routine;
            return (
              <button
                key={routine}
                type="button"
                onClick={() => setSelectedRoutine(routine)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  isSelected
                    ? 'bg-[#A4FF00] text-black'
                    : 'bg-[#1C1C1E] text-[#8E8E93] border border-[#2C2C2E]'
                }`}
              >
                {routine === 'ALL' ? 'All Routines' : routine}
              </button>
            );
          })}
        </div>
      )}

      {/* Weekly & Daily Groups */}
      {weeklyGroups.length === 0 ? (
        <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-6 text-center text-xs text-[#8E8E93]">
          No workouts logged yet. Finish a session in the Workout tab to see it
          grouped by week and day here.
        </div>
      ) : (
        <div className="space-y-5">
          {weeklyGroups.map((week) => (
            <div key={week.weekKey} className="space-y-2.5">
              {/* Week Header Summary */}
              <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#00D4FF]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Week of {week.weekLabel}</span>
                  </div>
                  <p className="text-xs text-[#8E8E93] mt-0.5 tabular-nums">
                    {week.sessionCount}{' '}
                    {week.sessionCount === 1 ? 'workout' : 'workouts'} ·{' '}
                    {week.setCount} sets
                  </p>
                </div>

                <div className="text-right tabular-nums">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#A4FF00]">
                    <Flame className="w-3.5 h-3.5" />
                    {Math.round(week.volumeKg).toLocaleString()} kg
                  </span>
                  <p className="text-[10px] uppercase tracking-wider text-[#8E8E93]">
                    Weekly Volume
                  </p>
                </div>
              </div>

              {/* Daily Rows (Mon - Sun) */}
              <div className="space-y-2">
                {week.days.map((day) => {
                  if (day.sessions.length === 0) {
                    return (
                      <div
                        key={day.dayKey}
                        className="bg-[#141416] border border-[#222225] rounded-xl px-4 py-2.5 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-[#6E6E73]">
                          {day.dayLabel}
                        </span>
                        <span className="text-[#6E6E73] italic">
                          No workout logged
                        </span>
                      </div>
                    );
                  }

                  return day.sessions.map((session) => {
                    const isExpanded = expandedSessionId === session.id;
                    const { totalSets, totalVolumeKg } = getSessionStats(session);
                    const sessionExercises = Array.isArray(session.exercises)
                      ? session.exercises
                      : [];

                    return (
                      <div
                        key={session.id}
                        className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSessionId(isExpanded ? null : session.id)
                          }
                          className="w-full p-4 flex items-center justify-between text-left active:bg-[#2C2C2E]/40 transition"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-[#FA114F]/15 text-[#FA114F] text-[11px] font-bold">
                                {day.dayLabel}
                              </span>
                              <span className="flex items-center gap-1 text-[11px] text-[#8E8E93] tabular-nums">
                                <Clock className="w-3 h-3" />
                                {Number(session.durationMinutes) || 0} min
                              </span>
                              <span className="text-[11px] text-[#8E8E93] tabular-nums">
                                · {totalSets} sets ·{' '}
                                {Math.round(totalVolumeKg).toLocaleString()} kg
                              </span>
                            </div>

                            <h3 className="text-base font-bold text-white flex items-center gap-2">
                              <Dumbbell className="w-4 h-4 text-[#A4FF00]" />
                              <span>{session.name || 'Workout Session'}</span>
                            </h3>

                            <p className="text-xs text-[#8E8E93]">
                              {sessionExercises
                                .map(
                                  (ex) =>
                                    exerciseById.get(ex.exerciseId)?.name ??
                                    'Exercise'
                                )
                                .join(' · ')}
                            </p>
                          </div>

                          {isExpanded ? (
                            <ChevronUp className="w-5 h-5 text-[#8E8E93] shrink-0" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-[#8E8E93] shrink-0" />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="px-4 pb-4 pt-2 border-t border-[#2C2C2E] space-y-3">
                            {sessionExercises.map((loggedEx, exIndex) => {
                              const exInfo = exerciseById.get(
                                loggedEx.exerciseId
                              );
                              const sets = Array.isArray(loggedEx.sets)
                                ? loggedEx.sets
                                : [];

                              return (
                                <div
                                  key={`${session.id}-ex-${exIndex}`}
                                  className="space-y-1.5"
                                >
                                  <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold text-white">
                                      {exInfo?.name ?? 'Custom Exercise'}
                                    </p>
                                    {exInfo?.muscleGroup && (
                                      <span className="text-[10px] uppercase font-semibold text-[#8E8E93]">
                                        {exInfo.muscleGroup}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap gap-1.5">
                                    {sets.map((s, sIndex) => (
                                      <span
                                        key={
                                          s.id ??
                                          `${session.id}-ex-${exIndex}-s-${sIndex}`
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-[#2C2C2E] text-xs text-white font-medium tabular-nums"
                                      >
                                        Set {sIndex + 1}:{' '}
                                        <strong className="text-[#A4FF00]">
                                          {Number(s.weight) || 0} kg
                                        </strong>{' '}
                                        × {Number(s.reps) || 0}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}

                            {'notes' in session &&
                              typeof session.notes === 'string' &&
                              session.notes.trim() && (
                                <div className="pt-2 border-t border-[#2C2C2E]/70 flex items-start gap-2 text-xs text-[#AEAEB2]">
                                  <StickyNote className="w-3.5 h-3.5 text-[#00D4FF] mt-0.5 shrink-0" />
                                  <span>{session.notes}</span>
                                </div>
                              )}
                          </div>
                        )}
                      </div>
                    );
                  });
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}