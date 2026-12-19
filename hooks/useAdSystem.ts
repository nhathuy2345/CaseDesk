"use client";

import { useState, useCallback, useEffect } from "react";

export type AdType = "hint" | "continue" | "reward" | "role_swap" | "cold_case" | "share" | "mini_game" | "rare_clue";

export interface AdConfig {
  duration: number; // seconds
  reward: {
    coins?: number;
    hint?: boolean;
    extraTime?: number; // seconds
    roleSwap?: boolean;
    coldCaseAccess?: boolean;
    rareClueBoost?: boolean;
  };
  cooldownHours: number;
  maxPerDay: number;
}

export const AD_CONFIGS: Record<AdType, AdConfig> = {
  hint: {
    duration: 30,
    reward: { coins: 20, hint: true },
    cooldownHours: 3,
    maxPerDay: 5,
  },
  continue: {
    duration: 30,
    reward: { coins: 50, extraTime: 900 }, // 15 minutes
    cooldownHours: 1,
    maxPerDay: 3,
  },
  reward: {
    duration: 15,
    reward: { coins: 30 },
    cooldownHours: 4,
    maxPerDay: 10,
  },
  role_swap: {
    duration: 15,
    reward: { coins: 50, roleSwap: true },
    cooldownHours: 24,
    maxPerDay: 1,
  },
  cold_case: {
    duration: 15,
    reward: { coins: 100, coldCaseAccess: true },
    cooldownHours: 6,
    maxPerDay: 2,
  },
  share: {
    duration: 15,
    reward: { coins: 100 },
    cooldownHours: 1,
    maxPerDay: 5,
  },
  mini_game: {
    duration: 30,
    reward: { coins: 50 },
    cooldownHours: 2,
    maxPerDay: 5,
  },
  rare_clue: {
    duration: 60,
    reward: { coins: 100, rareClueBoost: true },
    cooldownHours: 12,
    maxPerDay: 1,
  },
};

interface AdState {
  lastShown: number; // timestamp
  countToday: number;
  lastResetDate: string; // YYYY-MM-DD
}

const STORAGE_KEY = "casedesk-ad-state";

function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

function getInitialState(type: AdType): AdState {
  if (typeof window === "undefined") {
    return { lastShown: 0, countToday: 0, lastResetDate: getTodayString() };
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<Record<AdType, AdState>>;
      const state = parsed[type];
      if (!state) {
        return {
          lastShown: 0,
          countToday: 0,
          lastResetDate: getTodayString(),
        };
      }
      // Reset count if it's a new day
      if (state.lastResetDate !== getTodayString()) {
        return { lastShown: 0, countToday: 0, lastResetDate: getTodayString() };
      }
      return state;
    }
  } catch {
    // Ignore parse errors
  }
  return { lastShown: 0, countToday: 0, lastResetDate: getTodayString() };
}

export function useAdSystem() {
  const [adStates, setAdStates] = useState<Record<AdType, AdState>>(() => {
    const initial: Record<AdType, AdState> = {} as Record<AdType, AdState>;
    (Object.keys(AD_CONFIGS) as AdType[]).forEach((type) => {
      initial[type] = getInitialState(type);
    });
    return initial;
  });

  const [isAdPlaying, setIsAdPlaying] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Record<AdType, AdState>;
        const today = getTodayString();
        const normalized: Record<AdType, AdState> = {} as Record<AdType, AdState>;
        (Object.keys(AD_CONFIGS) as AdType[]).forEach((type) => {
          const state = parsed[type] || { lastShown: 0, countToday: 0, lastResetDate: today };
          if (state.lastResetDate !== today) {
            normalized[type] = { lastShown: 0, countToday: 0, lastResetDate: today };
          } else {
            normalized[type] = state;
          }
        });
        setAdStates(normalized);
      }
    } catch {
      // Ignore errors
    }
  }, []);

  const saveState = useCallback((type: AdType, state: AdState) => {
    setAdStates((prev) => {
      const next = { ...prev, [type]: state };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const canShowAd = useCallback(
    (type: AdType): boolean => {
      const config = AD_CONFIGS[type];
      const state = adStates[type];
      const now = Date.now();

      // Check daily limit
      if (state.countToday >= config.maxPerDay) {
        return false;
      }

      // Check cooldown
      const cooldownMs = config.cooldownHours * 60 * 60 * 1000;
      if (now - state.lastShown < cooldownMs) {
        return false;
      }

      return true;
    },
    [adStates]
  );

  const getTimeUntilNextAd = useCallback(
    (type: AdType): number => {
      const config = AD_CONFIGS[type];
      const state = adStates[type];
      const now = Date.now();

      if (state.countToday >= config.maxPerDay) {
        // Time until midnight
        const tomorrow = new Date();
        tomorrow.setHours(24, 0, 0, 0);
        return tomorrow.getTime() - now;
      }

      const cooldownMs = config.cooldownHours * 60 * 60 * 1000;
      const timeLeft = cooldownMs - (now - state.lastShown);
      return Math.max(0, timeLeft);
    },
    [adStates]
  );

  const showRewardedAd = useCallback(
    async (type: AdType): Promise<{ success: boolean; reward?: AdConfig["reward"]; error?: string }> => {
      if (isAdPlaying) {
        return { success: false, error: "Quảng cáo đang phát" };
      }

      if (!canShowAd(type)) {
        const timeLeft = getTimeUntilNextAd(type);
        const minutes = Math.ceil(timeLeft / 60000);
        const hours = Math.ceil(timeLeft / 3600000);
        let message = "";
        const state = adStates[type];
        const config = AD_CONFIGS[type];

        if (state.countToday >= config.maxPerDay) {
          message = "Hôm nay đã xem đủ quảng cáo cho tính năng này";
        } else if (hours >= 1) {
          message = `Cần chờ ${hours} giờ nữa`;
        } else {
          message = `Cần chờ ${minutes} phút nữa`;
        }

        return { success: false, error: message };
      }

      setIsAdPlaying(true);

      try {
        // In a real implementation, this would show an actual ad
        // For now, we simulate ad completion after the configured duration
        await new Promise((resolve) => setTimeout(resolve, AD_CONFIGS[type].duration * 1000));

        // Simulate ad completion (in real app, this would be triggered by ad SDK callback)
        const now = Date.now();
        const state = adStates[type];
        const newState: AdState = {
          lastShown: now,
          countToday: state.countToday + 1,
          lastResetDate: getTodayString(),
        };

        saveState(type, newState);
        setIsAdPlaying(false);

        return { success: true, reward: AD_CONFIGS[type].reward };
      } catch (error) {
        setIsAdPlaying(false);
        return { success: false, error: "Lỗi khi phát quảng cáo" };
      }
    },
    [adStates, canShowAd, getTimeUntilNextAd, isAdPlaying, saveState]
  );

  const getAdStatus = useCallback(
    (type: AdType): { available: boolean; timeLeft: number; countToday: number; maxPerDay: number } => {
      const config = AD_CONFIGS[type];
      const state = adStates[type];
      return {
        available: canShowAd(type),
        timeLeft: getTimeUntilNextAd(type),
        countToday: state.countToday,
        maxPerDay: config.maxPerDay,
      };
    },
    [adStates, canShowAd, getTimeUntilNextAd]
  );

  return {
    showRewardedAd,
    getAdStatus,
    isAdPlaying,
    canShowAd,
    getTimeUntilNextAd,
  };
}

// Helper hook for hint-specific ad logic
export function useAdHints(slug: string) {
  const { showRewardedAd, getAdStatus, isAdPlaying } = useAdSystem();
  const [hintsUsed, setHintsUsed] = useState(0);
  const [lastHintTime, setLastHintTime] = useState(0);

  // Load hints used from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`casedesk-progress-${slug}`);
      if (stored) {
        const progress = JSON.parse(stored);
        setHintsUsed(typeof progress.hintsUsed === "number" ? progress.hintsUsed : 0);
      }
    } catch {
      // Ignore
    }
  }, [slug]);

  const giveAdHint = useCallback(async () => {
    const result = await showRewardedAd("hint");
    if (result.success) {
      const nextHints = Math.min(hintsUsed + 1, 3);
      setHintsUsed(nextHints);
      setLastHintTime(Date.now());

      // Persist to localStorage
      try {
        const progressKey = `casedesk-progress-${slug}`;
        const stored = localStorage.getItem(progressKey);
        const progress = stored ? JSON.parse(stored) : {};
        localStorage.setItem(progressKey, JSON.stringify({ ...progress, hintsUsed: nextHints }));
      } catch {
        // Ignore
      }

      return { success: true, hintsUsed: nextHints, coins: result.reward?.coins };
    }
    return { success: false, error: result.error };
  }, [showRewardedAd, hintsUsed, slug]);

  const hintStatus = getAdStatus("hint");

  return {
    giveAdHint,
    hintsUsed,
    lastHintTime,
    hintStatus,
    isAdPlaying,
    maxHints: 3,
  };
}

// Helper hook for continue playing ad
export function useAdContinue() {
  const { showRewardedAd, getAdStatus, isAdPlaying } = useAdSystem();

  const continueWithAd = useCallback(async () => {
    const result = await showRewardedAd("continue");
    if (result.success) {
      return {
        success: true,
        extraTime: result.reward?.extraTime,
        coins: result.reward?.coins,
      };
    }
    return { success: false, error: result.error };
  }, [showRewardedAd]);

  const continueStatus = getAdStatus("continue");

  return {
    continueWithAd,
    continueStatus,
    isAdPlaying,
  };
}

// Helper hook for daily reward ad
export function useDailyAdReward() {
  const { showRewardedAd, getAdStatus, isAdPlaying } = useAdSystem();

  const claimDailyReward = useCallback(async () => {
    const result = await showRewardedAd("reward");
    if (result.success) {
      return { success: true, coins: result.reward?.coins };
    }
    return { success: false, error: result.error };
  }, [showRewardedAd]);

  const rewardStatus = getAdStatus("reward");

  return {
    claimDailyReward,
    rewardStatus,
    isAdPlaying,
  };
}

// Format time left for display
export function formatTimeLeft(ms: number): string {
  if (ms <= 0) return "Sẵn sàng";
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);

  if (hours > 0) return `${hours}g ${minutes}p`;
  if (minutes > 0) return `${minutes}p ${seconds}s`;
  return `${seconds}s`;
}