"use client";

import { useTranslation } from "react-i18next";
import AdHintButton from "@/components/AdHintButton";

interface HintDrawerProps {
  hints: string[];
  used: number;
  slug: string;
  onHintGiven: (hintsUsed: number, coins: number) => void;
}

export default function HintDrawer({ hints, used, slug, onHintGiven }: HintDrawerProps) {
  const { t } = useTranslation();
  const maxHints = 3;

  return (
    <aside className="hint-drawer">
      <div className="hint-drawer-heading">
        <span>{t("hints.title")}</span>
        <small>{t("hints.used", { used, max: maxHints })}</small>
      </div>
      {hints.slice(0, used).map((hint, index) => (
        <article key={hint} className="hint-level">
          <span>{t("hints.hint_1").replace("1", String(index + 1))}</span>
          <p>{hint}</p>
        </article>
      ))}
      {used < maxHints ? (
        <AdHintButton
          slug={slug}
          hintsUsed={used}
          maxHints={maxHints}
          onHintGiven={onHintGiven}
        />
      ) : (
        <p className="hint-empty">{t("hints.hint_unlocked")}</p>
      )}
    </aside>
  );
}
