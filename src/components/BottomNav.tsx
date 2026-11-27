'use client';

import { Activity, Dumbbell, Utensils, TrendingUp } from 'lucide-react';

export type NavTab = 'summary' | 'workout' | 'fuel' | 'exercises';

interface BottomNavProps {
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onSelect }: BottomNavProps) {
  const tabs: {
    id: NavTab;
    label: string;
    Icon: typeof Activity;
  }[] = [
    { id: 'summary', label: 'Summary', Icon: Activity },
    { id: 'workout', label: 'Workout', Icon: Dumbbell },
    { id: 'fuel', label: 'Fuel & Wt', Icon: Utensils },
    { id: 'exercises', label: 'Exercises', Icon: TrendingUp },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      style={{
        bottom: 'calc(env(safe-area-inset-bottom) + 14px)',
      }}
      className="fixed left-1/2 -translate-x-1/2 z-50 w-[calc(100%-28px)] max-w-md rounded-full bg-[#1C1C1E]/95 backdrop-blur-md border border-white/10 p-1.5 shadow-2xl"
    >
      <ul className="grid grid-cols-4 items-center gap-1">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                className={`w-full flex flex-col items-center justify-center py-2 px-1.5 rounded-full text-[11px] font-semibold transition ${
                  isActive
                    ? 'bg-[#2C2C2E] text-[#FA114F]'
                    : 'text-[#8E8E93] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 mb-1 stroke-[2.2]" />
                <span className="truncate">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}