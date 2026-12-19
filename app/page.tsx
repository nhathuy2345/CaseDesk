"use client";

import { useEffect, useState } from "react";
import type { CaseData, Rank } from "@/data/case";
import GameLanding from "@/components/GameLanding";
import { postAnalyticsEvent } from "@/lib/analytics-client";

type Progress = Record<
  string,
  { solved: boolean; rank: Rank }
>;

export default function Home() {
  const [cases, setCases] = useState<CaseData[]>([]);
  const [progress, setProgress] = useState<Progress>({});
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    const visitKey = "casedesk-analytics-visit-recorded";
    try {
      if (!sessionStorage.getItem(visitKey)) {
        void postAnalyticsEvent({ event: "visit" })
          .then(() => sessionStorage.setItem(visitKey, "1"))
          .catch(() => undefined);
      }
    } catch {
      void postAnalyticsEvent({ event: "visit" }).catch(() => undefined);
    }

    async function loadPublishedCases() {
      try {
        const response = await fetch("/api/cases", { cache: "no-store" });
        if (!response.ok) throw new Error("Không thể đọc hồ sơ từ máy chủ.");
        const payload = (await response.json()) as { cases?: CaseData[] };
        if (!payload.cases) throw new Error("Dữ liệu hồ sơ không hợp lệ.");
        const loaded = payload.cases;
        setCases(loaded);

        const nextProgress: Progress = {};
        loaded.forEach((item) => {
          const stored = localStorage.getItem(
            `casedesk-progress-${item.slug}`,
          );
          if (!stored) return;
          const parsed = JSON.parse(stored) as Partial<
            { solved: boolean; rank: Rank }
          >;
          if (parsed.solved && parsed.rank) {
            nextProgress[item.slug] = {
              solved: true,
              rank: parsed.rank,
            };
          }
        });
        setProgress(nextProgress);
      } catch (loadError) {
        setStorageError(
          loadError instanceof Error
            ? loadError.message
            : "Không thể đọc danh sách vụ án.",
        );
      }
    }
    void loadPublishedCases();
  }, []);

  const publishedCases = cases.filter(
    (item) => item.publicationStatus === "PUBLISHED",
  );

  return (
    <>
      {storageError && (
        <p className="landing-data-error">{storageError}</p>
      )}
      <GameLanding cases={publishedCases} progress={progress} />
    </>
  );
}
