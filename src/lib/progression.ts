import { Exercise, ExerciseProgression, WorkoutSession } from '@/types/fitness';

const DAY_MS = 24 * 60 * 60 * 1000;

function toTimestamp(dateStr: string | undefined): number {
  if (!dateStr) return 0;
  const time = new Date(dateStr).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export function calculateExerciseProgression(
  exercise: Exercise,
  sessions: WorkoutSession[],
  now: Date = new Date()
): ExerciseProgression {
  const safeSessions = Array.isArray(sessions) ? sessions : [];
  const nowTime = now.getTime();
  const sevenDaysAgo = nowTime - 7 * DAY_MS;
  const fourteenDaysAgo = nowTime - 14 * DAY_MS;
  const thirtyDaysAgo = nowTime - 30 * DAY_MS;
  const sixtyDaysAgo = nowTime - 60 * DAY_MS;

  const sortedSessions = [...safeSessions].sort(
    (a, b) => toTimestamp(a.date) - toTimestamp(b.date)
  );

  let currentWeekMax: number | null = null;
  let previousWeekMax: number | null = null;
  let currentMonthMax: number | null = null;
  let previousMonthMax: number | null = null;
  let allTimePR = 0;
  let estimated1RM = 0;

  const history: ExerciseProgression['history'] = [];

  for (const session of sortedSessions) {
    const sessionExercises = Array.isArray(session.exercises)
      ? session.exercises
      : [];
    const entry = sessionExercises.find((e) => e.exerciseId === exercise.id);
    if (!entry) continue;

    const sets = Array.isArray(entry.sets) ? entry.sets : [];
    const validSets = sets.filter(
      (s) => (Number(s.weight) || 0) > 0 && (Number(s.reps) || 0) > 0
    );
    if (validSets.length === 0) continue;

    const sessionTime = toTimestamp(session.date);
    let sessionMaxWeight = 0;
    let bestSetReps = 0;
    let totalVolume = 0;

    for (const s of validSets) {
      const weight = Number(s.weight) || 0;
      const reps = Number(s.reps) || 0;
      totalVolume += weight * reps;

      if (weight > sessionMaxWeight) {
        sessionMaxWeight = weight;
        bestSetReps = reps;
      } else if (weight === sessionMaxWeight && reps > bestSetReps) {
        bestSetReps = reps;
      }

      const e1rm = Math.round(weight * (1 + reps / 30) * 10) / 10;
      if (e1rm > estimated1RM) estimated1RM = e1rm;
    }

    if (sessionMaxWeight > allTimePR) {
      allTimePR = sessionMaxWeight;
    }

    if (sessionTime >= sevenDaysAgo && sessionTime <= nowTime) {
      currentWeekMax = Math.max(currentWeekMax ?? 0, sessionMaxWeight);
    } else if (sessionTime >= fourteenDaysAgo && sessionTime < sevenDaysAgo) {
      previousWeekMax = Math.max(previousWeekMax ?? 0, sessionMaxWeight);
    }

    if (sessionTime >= thirtyDaysAgo && sessionTime <= nowTime) {
      currentMonthMax = Math.max(currentMonthMax ?? 0, sessionMaxWeight);
    } else if (sessionTime >= sixtyDaysAgo && sessionTime < thirtyDaysAgo) {
      previousMonthMax = Math.max(previousMonthMax ?? 0, sessionMaxWeight);
    }

    const d = new Date(sessionTime || Date.now());
    history.push({
      date: session.date,
      shortDate: d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      maxWeight: sessionMaxWeight,
      totalVolume,
      bestSetReps,
    });
  }

  if (currentWeekMax === null && history.length >= 2) {
    currentWeekMax = history[history.length - 1].maxWeight;
    previousWeekMax = history[history.length - 2].maxWeight;
  } else if (
    currentWeekMax !== null &&
    previousWeekMax === null &&
    history.length >= 2
  ) {
    previousWeekMax = history[history.length - 2].maxWeight;
  }

  const weeklyDelta =
    currentWeekMax !== null && previousWeekMax !== null
      ? Math.round((currentWeekMax - previousWeekMax) * 10) / 10
      : 0;

  if (
    currentMonthMax !== null &&
    previousMonthMax === null &&
    history.length >= 2
  ) {
    previousMonthMax = history[0].maxWeight;
  }

  const monthlyDelta =
    currentMonthMax !== null && previousMonthMax !== null
      ? Math.round((currentMonthMax - previousMonthMax) * 10) / 10
      : 0;

  return {
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    muscleGroup: exercise.muscleGroup,
    currentWeekMax,
    previousWeekMax,
    weeklyDelta,
    currentMonthMax,
    previousMonthMax,
    monthlyDelta,
    allTimePR,
    estimated1RM,
    history,
  };
}

export function getPreviousExerciseSets(
  exerciseId: string,
  sessions?: WorkoutSession[]
): { weight: number; reps: number }[] {
  const safeSessions = Array.isArray(sessions) ? sessions : [];
  if (safeSessions.length === 0) return [];

  const sorted = [...safeSessions].sort(
    (a, b) => toTimestamp(b.date) - toTimestamp(a.date)
  );

  for (const session of sorted) {
    const sessionExercises = Array.isArray(session.exercises)
      ? session.exercises
      : [];
    const found = sessionExercises.find((e) => e.exerciseId === exerciseId);
    const sets = Array.isArray(found?.sets) ? found.sets : [];
    if (sets.length > 0) {
      return sets.map((s) => ({
        weight: Number(s.weight) || 0,
        reps: Number(s.reps) || 0,
      }));
    }
  }

  return [];
}