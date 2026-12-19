"use client";

import { useState } from "react";
import { useAdHints, formatTimeLeft, AD_CONFIGS } from "@/hooks/useAdSystem";
import { useTranslation } from "react-i18next";

interface AdHintButtonProps {
  slug: string;
  hintsUsed: number;
  maxHints: number;
  onHintGiven: (hintsUsed: number, coins: number) => void;
  disabled?: boolean;
}

export default function AdHintButton({
  slug,
  hintsUsed,
  maxHints,
  onHintGiven,
  disabled = false,
}: AdHintButtonProps) {
  const { t } = useTranslation();
  const { giveAdHint, hintStatus, isAdPlaying } = useAdHints(slug);
  const [showCooldown, setShowCooldown] = useState(false);
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [showCoins, setShowCoins] = useState(false);

  const handleClick = async () => {
    if (hintsUsed >= maxHints) return;

    const result = await giveAdHint();
    if (result.success) {
      const nextHints = result.hintsUsed ?? hintsUsed;
      const coins = result.coins ?? 0;
      onHintGiven(nextHints, coins);
      setEarnedCoins(coins);
      setShowCoins(true);
      setTimeout(() => setShowCoins(false), 2000);
    } else if (result.error) {
      setShowCooldown(true);
      setTimeout(() => setShowCooldown(false), 3000);
    }
  };

  const canGiveHint = hintsUsed < maxHints && hintStatus.available && !isAdPlaying;
  const isOnCooldown = hintsUsed < maxHints && !hintStatus.available;

  if (hintsUsed >= maxHints) {
    return (
      <button
        type="button"
        disabled
        className="ad-hint-button maxed"
        title={t("hints.hint_unlocked")}
      >
        <span className="hint-icon">✓</span>
        <span className="hint-text">{t("hints.used", { used: hintsUsed, max: maxHints })}</span>
      </button>
    );
  }

  return (
    <div className="ad-hint-button-container">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || !canGiveHint || isAdPlaying}
        className={`ad-hint-button ${isAdPlaying ? "playing" : ""} ${isOnCooldown ? "cooldown" : ""}`}
        title={isOnCooldown ? `${t("gameplay.ad_cooldown", { time: formatTimeLeft(hintStatus.timeLeft) })}` : ""}
      >
        {isAdPlaying ? (
          <>
            <span className="hint-spinner" aria-hidden="true" />
            <span className="hint-text">{t("common.loading")}</span>
          </>
        ) : (
          <>
            <span className="hint-icon">🎬</span>
            <span className="hint-text">
              {canGiveHint
                ? `${t("hints.watch_ad")} (${AD_CONFIGS.hint.duration}s)`
                : isOnCooldown
                ? `${t("gameplay.ad_cooldown", { time: formatTimeLeft(hintStatus.timeLeft) })}`
                : t("hints.reveal")}
            </span>
          </>
        )}
        {showCoins && earnedCoins > 0 && (
          <span className="coins-earned">+{earnedCoins} {t("rewards.coins")}</span>
        )}
      </button>

      {showCooldown && (
        <div className="ad-hint-tooltip">
          {hintStatus.countToday >= AD_CONFIGS.hint.maxPerDay
            ? t("gameplay.no_ads_today")
            : t("gameplay.ad_cooldown", { time: formatTimeLeft(hintStatus.timeLeft) })}
        </div>
      )}

      <div className="hint-progress">
        <div
          className="hint-progress-bar"
          style={{ width: `${(hintsUsed / maxHints) * 100}%` }}
        />
        <span className="hint-progress-text">
          {t("hints.used", { used: hintsUsed, max: maxHints })}
        </span>
      </div>
    </div>
  );
}