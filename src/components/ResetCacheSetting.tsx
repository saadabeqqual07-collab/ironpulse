'use client';

import { useState } from 'react';
import { RotateCcw, Check, X } from 'lucide-react';

const DEFAULT_GOALS = {
  calories: 2000,
  protein: 170,
  carbs: 290,
  fat: 75,
};

interface ResetCacheSettingProps {
  onResetComplete?: () => void;
}

export async function performFullAppCacheReset(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.clear();
    window.localStorage.setItem(
      'ironpulse_v2_goals',
      JSON.stringify(DEFAULT_GOALS)
    );
    window.localStorage.setItem('ironpulse_v2_init', 'true');
  } catch {
    // Ignore storage errors
  }

  try {
    window.sessionStorage.clear();
  } catch {
    // Ignore sessionStorage errors
  }

  try {
    if ('caches' in window) {
      const cacheKeys = await window.caches.keys();
      await Promise.all(cacheKeys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // Ignore Cache API errors
  }

  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch {
    // Ignore Service Worker errors
  }
}

export function ResetCacheSetting({ onResetComplete }: ResetCacheSettingProps) {
  const [confirming, setConfirming] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleConfirmReset = async () => {
    if (isResetting) return;
    setIsResetting(true);
    await performFullAppCacheReset();
    onResetComplete?.();
    window.location.reload();
  };

  return (
    <div className="bg-[#1C1C1E] border border-[#2C2C2E] rounded-2xl p-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-white">Reset App &amp; Clear Cache</h3>
        <p className="text-xs text-[#8E8E93] mt-0.5">
          Wipes saved workouts, routines, weights, and offline cache back to 0.
        </p>
      </div>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="px-3.5 py-2 rounded-xl bg-[#2C2C2E] hover:bg-[#3A3A3C] text-[#FA114F] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 active:scale-95 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      ) : (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isResetting}
            onClick={handleConfirmReset}
            className="px-3 py-2 rounded-xl bg-[#FA114F] text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition disabled:opacity-60"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isResetting ? 'Wiping...' : 'Confirm'}</span>
          </button>
          <button
            type="button"
            disabled={isResetting}
            onClick={() => setConfirming(false)}
            aria-label="Cancel reset"
            className="p-2 rounded-xl bg-[#2C2C2E] text-[#E5E5EA] hover:text-white active:scale-95 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}