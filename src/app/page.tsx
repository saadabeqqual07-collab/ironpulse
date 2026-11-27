'use client';

import { useState } from 'react';
import { BottomNav, type NavTab } from '@/components/BottomNav';
import { ResetCacheSetting } from '@/components/ResetCacheSetting';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<NavTab>('summary');

  return (
    <div className="min-h-screen bg-black text-white">
      <main
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 96px)' }}
        className="max-w-md mx-auto px-4 pt-5 space-y-4"
      >
        {/* Keep your Summary / Workout / Fuel & Wt / Exercises views here */}
        {activeTab === 'summary' && (
          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight">Summary</h1>
            <ResetCacheSetting />
          </div>
        )}

        {activeTab === 'workout' && (
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Workout</h1>
          </div>
        )}

        {activeTab === 'fuel' && (
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Fuel &amp; Wt</h1>
          </div>
        )}

        {activeTab === 'exercises' && (
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Exercises</h1>
          </div>
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelect={setActiveTab} />
    </div>
  );
}