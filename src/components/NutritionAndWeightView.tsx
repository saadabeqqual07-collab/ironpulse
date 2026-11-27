// src/components/NutritionAndWeightView.tsx
'use client';

import { useState } from 'react';
import { FoodEntry, NutritionGoals, WeightEntry } from '@/types/fitness';
import { getTodayKey } from '@/lib/seedData';
import { Plus, Scale, Trash2, Utensils } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface Props {
  foodEntries: FoodEntry[];
  goals: NutritionGoals;
  weights: WeightEntry[];
  onAddFood: (entry: FoodEntry) => void;
  onDeleteFood?: (id: string) => void;
  onUpdateGoals: (goals: NutritionGoals) => void;
  onAddWeight: (entry: WeightEntry) => void;
}

export function NutritionAndWeightView({
  foodEntries,
  goals,
  weights,
  onAddFood,
  onDeleteFood,
  onUpdateGoals,
  onAddWeight,
}: Props) {
  const today = getTodayKey();
  const todaysMeals = foodEntries.filter((f) => f.date === today);

  const eaten = todaysMeals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const remainingCalories = goals.calories - eaten.calories;
  const reachedGoal = eaten.calories >= goals.calories;

  // Meal form
  const [mealName, setMealName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  // Goal edit
  const [editingGoals, setEditingGoals] = useState(false);
  const [goalCal, setGoalCal] = useState(String(goals.calories));
  const [goalProt, setGoalProt] = useState(String(goals.protein));
  const [goalCarb, setGoalCarb] = useState(String(goals.carbs));
  const [goalFat, setGoalFat] = useState(String(goals.fat));

  // Body weight form
  const [newWeight, setNewWeight] = useState('');

  const handleAddMeal = () => {
    if (!mealName.trim() || !kcal) return;
    onAddFood({
      id: `food-${Date.now()}`,
      name: mealName.trim(),
      calories: Number(kcal) || 0,
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fat: Number(fat) || 0,
      date: today,
    });
    setMealName('');
    setKcal('');
    setProtein('');
    setCarbs('');
    setFat('');
  };

  const handleLogWeight = () => {
    const val = parseFloat(newWeight);
    if (!val || val <= 0) return;
    onAddWeight({
      id: `wt-${Date.now()}`,
      weightKg: val,
      date: new Date().toISOString(),
    });
    setNewWeight('');
  };

  const sortedWeights = [...weights].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const latestWeight = sortedWeights[sortedWeights.length - 1]?.weightKg ?? null;
  const firstWeight = sortedWeights[0]?.weightKg ?? null;
  const weightDelta =
    latestWeight !== null && firstWeight !== null
      ? Math.round((latestWeight - firstWeight) * 10) / 10
      : 0;

  const chartWeights = sortedWeights.map((w) => ({
    date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    kg: w.weightKg,
  }));

  const macroBar = (label: string, current: number, target: number, color: string) => {
    const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs tabular-nums">
          <span className="text-white font-medium">{label}</span>
          <span className="text-[#8E8E93]">
            {current} / {target}g
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#2C2C2E] overflow-hidden">
          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-28">
      <div className="pt-2 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A4FF00]">
            Fuel & Body
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white mt-0.5">Calories & Weight</h1>
        </div>
        <button
          onClick={() => setEditingGoals(!editingGoals)}
          className="px-3 py-1.5 rounded-xl bg-[#1C1C1E] border border-[#2C2C2E] text-xs font-semibold text-[#00D4FF]"
        >
          {editingGoals ? 'Close Goals' : 'Edit Goals'}
        </button>
      </div>

      {editingGoals && (
        <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-white">Daily Targets</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              inputMode="numeric"
              value={goalCal}
              onChange={(e) => setGoalCal(e.target.value)}
              placeholder="Calories"
              className="bg-[#2C2C2E] rounded-xl px-3 py-2 text-base text-white tabular-nums"
            />
            <input
              type="number"
              inputMode="numeric"
              value={goalProt}
              onChange={(e) => setGoalProt(e.target.value)}
              placeholder="Protein (g)"
              className="bg-[#2C2C2E] rounded-xl px-3 py-2 text-base text-white tabular-nums"
            />
            <input
              type="number"
              inputMode="numeric"
              value={goalCarb}
              onChange={(e) => setGoalCarb(e.target.value)}
              placeholder="Carbs (g)"
              className="bg-[#2C2C2E] rounded-xl px-3 py-2 text-base text-white tabular-nums"
            />
            <input
              type="number"
              inputMode="numeric"
              value={goalFat}
              onChange={(e) => setGoalFat(e.target.value)}
              placeholder="Fat (g)"
              className="bg-[#2C2C2E] rounded-xl px-3 py-2 text-base text-white tabular-nums"
            />
          </div>
          <button
            onClick={() => {
              onUpdateGoals({
                calories: Number(goalCal) || 2500,
                protein: Number(goalProt) || 160,
                carbs: Number(goalCarb) || 280,
                fat: Number(goalFat) || 70,
              });
              setEditingGoals(false);
            }}
            className="w-full py-2.5 rounded-xl bg-[#A4FF00] text-black font-bold text-sm"
          >
            Save Targets
          </button>
        </div>
      )}

      {/* Today's Calories & Macros Card */}
      <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8E8E93]">
              <Utensils className="w-4 h-4 text-[#A4FF00]" />
              TODAY&apos;S CALORIES
            </div>
            <div className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-3xl font-bold text-white">{eaten.calories}</span>
              <span className="text-xs text-[#8E8E93]">/ {goals.calories} kcal eaten</span>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold tabular-nums ${
              reachedGoal
                ? 'bg-[#A4FF00]/15 text-[#A4FF00]'
                : 'bg-[#00D4FF]/15 text-[#00D4FF]'
            }`}
          >
            {reachedGoal ? 'Goal Reached' : `${remainingCalories} left`}
          </span>
        </div>

        <div className="space-y-2.5">
          {macroBar('Protein', eaten.protein, goals.protein, '#FA114F')}
          {macroBar('Carbs', eaten.carbs, goals.carbs, '#00D4FF')}
          {macroBar('Fat', eaten.fat, goals.fat, '#A4FF00')}
        </div>

        {/* Quick Log Meal */}
        <div className="pt-2 border-t border-[#2C2C2E] space-y-2">
          <input
            value={mealName}
            onChange={(e) => setMealName(e.target.value)}
            placeholder="Meal or food name..."
            className="w-full bg-[#2C2C2E] rounded-xl px-3 py-2 text-base text-white placeholder-[#8E8E93]"
          />
          <div className="grid grid-cols-4 gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={kcal}
              onChange={(e) => setKcal(e.target.value)}
              placeholder="kcal"
              className="bg-[#2C2C2E] rounded-xl px-2 py-2 text-base text-white text-center tabular-nums"
            />
            <input
              type="number"
              inputMode="numeric"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              placeholder="P (g)"
              className="bg-[#2C2C2E] rounded-xl px-2 py-2 text-base text-white text-center tabular-nums"
            />
            <input
              type="number"
              inputMode="numeric"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              placeholder="C (g)"
              className="bg-[#2C2C2E] rounded-xl px-2 py-2 text-base text-white text-center tabular-nums"
            />
            <input
              type="number"
              inputMode="numeric"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
              placeholder="F (g)"
              className="bg-[#2C2C2E] rounded-xl px-2 py-2 text-base text-white text-center tabular-nums"
            />
          </div>
          <button
            onClick={handleAddMeal}
            className="w-full py-2.5 rounded-xl bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white font-semibold text-sm flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-[#A4FF00]" /> Log Meal
          </button>
        </div>

        {/* Today's Food List */}
        {todaysMeals.length > 0 && (
          <div className="divide-y divide-[#2C2C2E] pt-1">
            {todaysMeals.map((m) => (
              <div key={m.id} className="py-2 flex items-center justify-between text-xs">
                <div>
                  <p className="text-white font-medium text-sm">{m.name}</p>
                  <p className="text-[#8E8E93] tabular-nums">
                    {m.calories} kcal • P {m.protein}g • C {m.carbs}g • F {m.fat}g
                  </p>
                </div>
                <button
                  onClick={() => onDeleteFood?.(m.id)}
                  className="text-[#8E8E93] p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Body Weight Progress Card */}
      <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8E8E93]">
              <Scale className="w-4 h-4 text-[#00D4FF]" />
              BODY WEIGHT
            </div>
            <div className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-3xl font-bold text-white">
                {latestWeight !== null ? `${latestWeight} kg` : '—'}
              </span>
              <span className="text-xs text-[#A4FF00] font-semibold">
                {weightDelta > 0 ? `+${weightDelta} kg` : `${weightDelta} kg`} trend
              </span>
            </div>
          </div>
          <div className="flex gap-1.5">
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder="kg"
              className="w-20 bg-[#2C2C2E] rounded-xl px-2.5 py-2 text-base text-white text-center tabular-nums"
            />
            <button
              onClick={handleLogWeight}
              className="px-3 py-2 rounded-xl bg-[#00D4FF] text-black font-bold text-xs"
            >
              Log
            </button>
          </div>
        </div>

        {chartWeights.length >= 2 && (
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartWeights} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2C2C2E" vertical={false} />
                <XAxis dataKey="date" stroke="#8E8E93" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#8E8E93" fontSize={11} tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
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
                  dataKey="kg"
                  stroke="#00D4FF"
                  strokeWidth={3}
                  dot={{ r: 3.5, fill: '#00D4FF' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}