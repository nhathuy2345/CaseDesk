"use client";

import { useEffect, useRef, useState } from "react";
import type { CaseData, Clue, Rank } from "@/data/case";
import { normalizeAnswer } from "@/data/case";
import CaseClosedReport from "./CaseClosedReport";
import HintDrawer from "./HintDrawer";
import { useTranslation } from "react-i18next";
import "@/i18n";
import { useAdContinue } from "@/hooks/useAdSystem";
import { adaptCaseToSuspects } from "@/lib/case-adapter";
import type { DossierFolder } from "./DossierFolderNav";

type DeskTab = "calculator" | "notebook" | "hints" | "verdict";

type SavedProgress = {
  solved: boolean;
  rank: Rank;
  hintsUsed: number;
  currentStep: number;
  wrongAttempts?: number;
  wrongSteps?: number[];
  usedSolution?: boolean;
  elapsedSeconds?: number;
  challengeMode?: boolean;
  raceMode?: boolean;
  raceLimitSeconds?: number;
  raceEndAt?: number | null;
  dailyChallengeDate?: string;
};

function rankForVerdict(hintsUsed: number, wrongAttempts: number): Rank {
  if (hintsUsed === 0 && wrongAttempts === 0) return "S";
  if (hintsUsed <= 1 && wrongAttempts <= 1) return "A";
  if (hintsUsed <= 2 && wrongAttempts <= 2) return "B";
  return "C";
}

function calculateTotal(value: string) {
  if (!value.trim()) return null;
  const parts = value.split("+").map((part) => part.trim());
  if (parts.some((part) => !/^\d{1,12}$/.test(part))) return null;
  return parts.reduce((total, part) => total + Number(part), 0);
}

export default function DetectiveDesk({
  caseData,
  slug,
  interrogationHits = 0,
  cipherConnected = false,
  pinnedClues = [],
  completedFolders,
  onNavigateFolder,
  onSolved,
  onStepChange,
  onReset,
}: {
  caseData: CaseData;
  slug: string;
  interrogationHits?: number;
  cipherConnected?: boolean;
  pinnedClues?: Clue[];
  completedFolders?: Partial<Record<DossierFolder, boolean>>;
  onNavigateFolder?: (folder: DossierFolder) => void;
  onSolved?: (rank: Rank) => void;
  onStepChange?: (step: number) => void;
  onReset?: () => void;
}) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<DeskTab>("calculator");
  const [hintsUsed, setHintsUsed] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [verdictStep, setVerdictStep] = useState<1 | 2 | 3>(1);
  const [selectedSuspectId, setSelectedSuspectId] = useState("");
  const [selectedResolution, setSelectedResolution] = useState("");
  const [selectedEvidenceId, setSelectedEvidenceId] = useState("");
  const [verdictError, setVerdictError] = useState("");
  const [wrongStep, setWrongStep] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [rank, setRank] = useState<Rank>("C");
  const [notes, setNotes] = useState("");
  const [calculator, setCalculator] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [storageError, setStorageError] = useState("");
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [wrongSteps, setWrongSteps] = useState<number[]>([]);
  const [usedSolution, setUsedSolution] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [challengeMode, setChallengeMode] = useState(false);
  const [raceMode, setRaceMode] = useState(false);
  const [raceLimitSeconds, setRaceLimitSeconds] = useState(1800);
  const [raceEndAt, setRaceEndAt] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(1800);
  const [timeExpired, setTimeExpired] = useState(false);
  const [unlockNotice, setUnlockNotice] = useState(false);
  const { continueWithAd, continueStatus, isAdPlaying } = useAdContinue();
  const wasVerdictUnlocked = useRef(false);

  const suspects = adaptCaseToSuspects(caseData);
  const expectedSuspectId =
    caseData.verdict?.suspectId ?? suspects[0]?.id ?? "";
  const expectedResolution =
    caseData.verdict?.correctResolution ??
    caseData.questions[1]?.acceptedAnswers?.[0] ??
    "";
  const expectedEvidenceId =
    caseData.verdict?.evidenceId ?? caseData.document.clue.id;
  const resolutionChoices =
    caseData.verdict?.resolutionChoices ??
    caseData.questions[1]?.choices ??
    caseData.questions[1]?.acceptedAnswers ??
    [];
  const verdictUnlocked = Boolean(
    completedFolders?.overview &&
      completedFolders?.scene &&
      completedFolders?.testimony &&
      completedFolders?.documents &&
      completedFolders?.cipher,
  );

  useEffect(() => {
    if (verdictUnlocked && !wasVerdictUnlocked.current) {
      setUnlockNotice(true);
      window.setTimeout(() => setUnlockNotice(false), 3200);
    }
    wasVerdictUnlocked.current = verdictUnlocked;
  }, [verdictUnlocked]);

  useEffect(() => {
    try {
      const progressKey = `casedesk-progress-${slug}`;
      const notesKey = `casedesk-notes-${slug}`;
      const stored = localStorage.getItem(progressKey);
      const progress = stored
        ? (JSON.parse(stored) as Partial<SavedProgress>)
        : {};
      setHintsUsed(typeof progress.hintsUsed === "number" ? progress.hintsUsed : 0);
      setWrongAttempts(
        typeof progress.wrongAttempts === "number" ? progress.wrongAttempts : 0,
      );
      setWrongSteps(
        Array.isArray(progress.wrongSteps)
          ? progress.wrongSteps.filter((n): n is number => typeof n === "number")
          : [],
      );
      setUsedSolution(Boolean(progress.usedSolution));
      setElapsedSeconds(
        typeof progress.elapsedSeconds === "number" ? progress.elapsedSeconds : 0,
      );
      setChallengeMode(Boolean(progress.challengeMode));
      setRaceMode(Boolean(progress.raceMode));
      const savedRaceLimit =
        typeof progress.raceLimitSeconds === "number"
          ? progress.raceLimitSeconds
          : 1800;
      setRaceLimitSeconds(savedRaceLimit);
      const savedRaceEndAt =
        typeof progress.raceEndAt === "number" ? progress.raceEndAt : null;
      setRaceEndAt(savedRaceEndAt);
      if (savedRaceEndAt) {
        const remaining = Math.max(
          0,
          Math.ceil((savedRaceEndAt - Date.now()) / 1000),
        );
        setTimeRemaining(remaining);
        setTimeExpired(remaining === 0);
      } else {
        setTimeRemaining(savedRaceLimit);
      }

      const params = new URLSearchParams(window.location.search);
      if (params.get("challenge") === "daily") {
        const limit =
          Number(params.get("limit")) === 3600 ? 3600 : 1800;
        const todayKey = new Date().toISOString().slice(0, 10);
        const existingEndAt =
          progress.dailyChallengeDate === todayKey &&
          typeof progress.raceEndAt === "number"
            ? progress.raceEndAt
            : null;
        const nextEndAt =
          existingEndAt && existingEndAt > Date.now()
            ? existingEndAt
            : Date.now() + limit * 1000;
        const remaining = Math.max(
          0,
          Math.ceil((nextEndAt - Date.now()) / 1000),
        );
        setRaceMode(true);
        setRaceLimitSeconds(limit);
        setRaceEndAt(nextEndAt);
        setTimeRemaining(remaining);
        setTimeExpired(remaining === 0);
        persistProgress({
          raceMode: true,
          raceLimitSeconds: limit,
          raceEndAt: nextEndAt,
          dailyChallengeDate: todayKey,
        });
      }
      const savedStep =
        typeof progress.currentStep === "number" ? progress.currentStep : 0;
      setCurrentStep(savedStep);
      onStepChange?.(savedStep);
      setSolved(Boolean(progress.solved));
      if (progress.rank) setRank(progress.rank);
      setNotes(localStorage.getItem(notesKey) ?? "");
    } catch {
      setStorageError("Không thể đọc tiến độ từ trình duyệt.");
    }
  }, [slug, onStepChange]);

  const wrongAttemptLockedOut =
    challengeMode && wrongAttempts >= 3 && !solved;
  const raceLockedOut = raceMode && timeExpired && !solved;
  const challengeLockedOut = wrongAttemptLockedOut || raceLockedOut;

  useEffect(() => {
    if (solved || challengeLockedOut) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next % 10 === 0) {
          persistProgress({ elapsedSeconds: next, raceEndAt });
        }
        return next;
      });
      if (raceMode && raceEndAt) {
        const remaining = Math.max(
          0,
          Math.ceil((raceEndAt - Date.now()) / 1000),
        );
        setTimeRemaining(remaining);
        if (remaining === 0) setTimeExpired(true);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [solved, challengeLockedOut, raceMode, raceEndAt]);

  function persistProgress(next: Partial<SavedProgress>) {
    try {
      const progressKey = `casedesk-progress-${slug}`;
      const stored = localStorage.getItem(progressKey);
      const progress = stored
        ? (JSON.parse(stored) as Partial<SavedProgress>)
        : {};
      localStorage.setItem(progressKey, JSON.stringify({ ...progress, ...next }));
    } catch {
      setStorageError("Không thể lưu tiến độ trên trình duyệt.");
    }
  }

  function revealHint(nextHints: number, coins: number) {
    setHintsUsed(nextHints);
    persistProgress({ hintsUsed: nextHints });
    // Could show coins earned notification here
  }

  function saveNotes(value: string) {
    setNotes(value);
    try {
      localStorage.setItem(`casedesk-notes-${slug}`, value);
    } catch {
      setStorageError("Không thể lưu sổ tay.");
    }
  }

  function submitVerdict(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const stage = verdictStep;
    let error = "";

    if (stage === 1 && selectedSuspectId !== expectedSuspectId) {
      error = "Bước 1 chưa khớp — nghi phạm chưa phù hợp với bằng chứng.";
    }
    if (
      stage === 2 &&
      normalizeAnswer(selectedResolution) !== normalizeAnswer(expectedResolution)
    ) {
      error = "Bước 2 chưa khớp — hướng giải quyết hoặc động cơ chưa đúng.";
    }
    if (stage === 2 && selectedEvidenceId !== expectedEvidenceId) {
      error = "Bước 2 chưa khớp — bằng chứng then chốt chưa phù hợp.";
    }
    if (stage === 3) {
      if (selectedSuspectId !== expectedSuspectId) {
        error = "Bước 1 chưa khớp — nghi phạm cần được xem lại.";
      } else if (
        normalizeAnswer(selectedResolution) !==
        normalizeAnswer(expectedResolution)
      ) {
        error = "Bước 2 chưa khớp — hướng giải quyết cần được xem lại.";
      } else if (selectedEvidenceId !== expectedEvidenceId) {
        error = "Bước 2 chưa khớp — bằng chứng then chốt cần được xem lại.";
      }
    }

    if (error) {
      const nextWrongAttempts = wrongAttempts + 1;
      const nextWrongSteps = wrongSteps.includes(stage)
        ? wrongSteps
        : [...wrongSteps, stage];
      setVerdictError(error);
      setWrongStep(stage);
      setWrongAttempts(nextWrongAttempts);
      setWrongSteps(nextWrongSteps);
      persistProgress({
        wrongAttempts: nextWrongAttempts,
        wrongSteps: nextWrongSteps,
      });
      return;
    }

    setVerdictError("");
    setWrongStep(null);
    if (stage < 3) {
      setVerdictStep((stage + 1) as 2 | 3);
      return;
    }

    const earnedRank = rankForVerdict(hintsUsed, wrongAttempts);
    setRank(earnedRank);
    setSolved(true);
    onSolved?.(earnedRank);
    onStepChange?.(3);
    persistProgress({
      solved: true,
      rank: earnedRank,
      hintsUsed,
      currentStep: 3,
      wrongAttempts,
      wrongSteps,
      usedSolution,
      elapsedSeconds,
      challengeMode,
    });
    void fetch("/api/cases/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        rank: earnedRank,
        wrongSteps,
      }),
    }).catch(() => undefined);
    const playerName =
      localStorage.getItem("casedesk-player-name")?.trim() ||
      "Điều tra viên";
    void fetch("/api/leaderboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        playerName,
        elapsedSeconds,
        rank: earnedRank,
      }),
    }).catch(() => undefined);
  }

  function insertTimestamp() {
    const stamp = new Date().toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
    });
    saveNotes(`${notes}${notes ? "\n" : ""}[${stamp}] `);
  }

  function evaluateCalculator() {
    const result = calculateTotal(calculator);
    if (result !== null) {
      setHistory((current) => [`${calculator} = ${result.toLocaleString("vi-VN")}`, ...current].slice(0, 5));
    }
  }

  function handleRetry() {
    try {
      localStorage.removeItem(`casedesk-progress-${slug}`);
      localStorage.removeItem(`casedesk-pinned-${slug}`);
      localStorage.removeItem(`casedesk-board-${slug}`);
      localStorage.removeItem(`casedesk-interrogations-${slug}`);
    } catch {
      // Bỏ qua nếu trình duyệt chặn xóa storage.
    }
    setHintsUsed(0);
    setCurrentStep(0);
    setVerdictStep(1);
    setSelectedSuspectId("");
    setSelectedResolution("");
    setSelectedEvidenceId("");
    setVerdictError("");
    setWrongStep(null);
    setSolved(false);
    setRank("C");
    setWrongAttempts(0);
    setWrongSteps([]);
    setUsedSolution(false);
    setElapsedSeconds(0);
    setRaceMode(false);
    setRaceLimitSeconds(1800);
    setRaceEndAt(null);
    setTimeRemaining(1800);
    setTimeExpired(false);
    onStepChange?.(0);
    onReset?.();
  }

  function toggleChallengeMode() {
    const next = !challengeMode;
    setChallengeMode(next);
    persistProgress({ challengeMode: next });
  }

  function toggleRaceMode() {
    const next = !raceMode;
    const nextEndAt = next ? Date.now() + raceLimitSeconds * 1000 : null;
    setRaceMode(next);
    setRaceEndAt(nextEndAt);
    setTimeRemaining(raceLimitSeconds);
    setTimeExpired(false);
    persistProgress({
      raceMode: next,
      raceLimitSeconds,
      raceEndAt: nextEndAt,
    });
  }

  function changeRaceLimit(seconds: number) {
    setRaceLimitSeconds(seconds);
    setTimeRemaining(seconds);
    const nextEndAt = raceMode ? Date.now() + seconds * 1000 : null;
    setRaceEndAt(nextEndAt);
    setTimeExpired(false);
    persistProgress({
      raceLimitSeconds: seconds,
      raceEndAt: nextEndAt,
    });
  }

  async function continueRaceWithAd() {
    const result = await continueWithAd();
    if (!result.success || !result.extraTime) return;
    const nextEndAt = Date.now() + result.extraTime * 1000;
    setRaceEndAt(nextEndAt);
    setTimeRemaining(result.extraTime);
    setTimeExpired(false);
    persistProgress({ raceEndAt: nextEndAt });
  }

  if (solved) {
    return (
      <CaseClosedReport
        caseData={caseData}
        rank={rank}
        hintsUsed={hintsUsed}
        wrongAttempts={wrongAttempts}
        wrongSteps={wrongSteps}
        usedSolution={usedSolution}
        elapsedSeconds={elapsedSeconds}
        challengeMode={challengeMode}
        interrogationHits={interrogationHits}
        onRetry={handleRetry}
      />
    );
  }

  const calculatorResult = calculateTotal(calculator);
  const timerLabel = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(
    elapsedSeconds % 60,
  ).padStart(2, "0")}`;
  const raceTimerLabel = `${String(Math.floor(timeRemaining / 60)).padStart(2, "0")}:${String(
    timeRemaining % 60,
  ).padStart(2, "0")}`;

  return (
    <section className="workbench">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#72573a]/70 bg-[#1e140d] px-3 py-2">
        <span className="font-mono text-xs text-[#ddb75f]">
          ⏱ {timerLabel} · {t("gameplay.wrong_attempts", { count: wrongAttempts })}
        </span>
        <button
          type="button"
          onClick={toggleChallengeMode}
          className={`rounded border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
            challengeMode
              ? "border-[#9e2a2b] bg-[#9e2a2b]/25 text-[#f3e6ce]"
              : "border-[#72573a] text-[#bda98b] hover:border-[#c9a24b]"
          }`}
        >
          {challengeMode ? t("gameplay.challenge_mode") + ": BẬT" : t("gameplay.challenge_mode") + ": TẮT"}
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#72573a]/70 bg-[#1e140d] px-3 py-2">
        <span className="font-mono text-xs text-[#ddb75f]">
          ⏳ Race Against Time: {raceMode ? raceTimerLabel : "TẮT"}
        </span>
        <div className="flex items-center gap-2">
          <select
            value={raceLimitSeconds}
            onChange={(event) => changeRaceLimit(Number(event.target.value))}
            className="rounded border border-[#72573a] bg-[#1e140d] px-2 py-1 font-mono text-[10px] text-[#ddb75f]"
            aria-label="Thời gian thử thách"
          >
            <option value={1800}>30 phút</option>
            <option value={3600}>60 phút</option>
          </select>
          <button
            type="button"
            onClick={toggleRaceMode}
            className={`rounded border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
              raceMode
                ? "border-[#9e2a2b] bg-[#9e2a2b]/25 text-[#f3e6ce]"
                : "border-[#72573a] text-[#bda98b] hover:border-[#c9a24b]"
            }`}
          >
            {raceMode ? "Thời gian: BẬT" : "Thời gian: TẮT"}
          </button>
        </div>
      </div>

      {challengeLockedOut && (
        <div className="mb-3 rounded border border-[#9e2a2b] bg-[#9e2a2b]/15 p-3 text-[#f3e6ce]">
          <strong className="block font-serif text-sm text-[#efaaa5]">
            {raceLockedOut
              ? "Hết thời gian điều tra"
              : "Hồ sơ bị niêm phong (Quá 3 lần sai trong chế độ Thử thách)"}
          </strong>
          <p className="mt-1 font-sans text-xs text-[#cbb99c]">
            {raceLockedOut
              ? "Xem quảng cáo để thêm 15 phút và tiếp tục vụ án."
              : "Hãy kiểm tra lại toàn bộ vật chứng và thử thách lại từ đầu để lấy Rank S."}
          </p>
          {raceLockedOut ? (
            <button
              type="button"
              onClick={() => void continueRaceWithAd()}
              disabled={!continueStatus.available || isAdPlaying}
              className="mt-2.5 rounded border border-[#c9a24b] bg-[#c9a24b] px-3 py-1.5 font-sans text-xs font-semibold text-[#1e140d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAdPlaying
                ? "Đang phát quảng cáo..."
                : "Xem quảng cáo 30s · +15 phút"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRetry}
              className="mt-2.5 rounded border border-[#c9a24b] bg-[#c9a24b] px-3 py-1.5 font-sans text-xs font-semibold text-[#1e140d]"
            >
              Thử thách lại từ đầu
            </button>
          )}
        </div>
      )}
      <div className="workbench-header">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-acid">
            {t("common.menu")} / {t("case.verdict")}
          </div>
          <div className="mt-1 font-sans text-xs text-[#84929b]">
            {t("calculator.title")}, {t("notebook.title")} & {t("verdict.title")}
          </div>
        </div>
        <span className="workbench-live"><i /> LIVE</span>
      </div>

      <nav className="desk-tool-dock" aria-label={t("case.evidence")}>
        {([
          ["calculator", "＋", t("calculator.title")],
          ["notebook", "✎", t("notebook.title")],
          ["hints", "?", `${t("hints.title")} (${hintsUsed}/3)`],
          [
            "verdict",
            verdictUnlocked ? "✓" : "🔒",
            verdictUnlocked ? "Kết luận · SẴN SÀNG" : "Kết luận · CHƯA ĐỦ ĐIỀU KIỆN",
          ],
        ] as [DeskTab, string, string][]).map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`${activeTab === id ? "is-active" : ""} ${
              id === "verdict" && verdictUnlocked ? "is-ready" : ""
            } ${id === "verdict" && !verdictUnlocked ? "is-locked" : ""}`}
          >
            <span>{icon}</span>
            <strong>{label}</strong>
          </button>
        ))}
      </nav>

      <div className={`workbench-body workbench-body-${activeTab}`}>
        {activeTab === "calculator" && (
          <div className="desk-object calculator-object">
            <div className="desk-object-top">
              <span>Máy cộng nhanh</span>
              <small>Đặt phép tính trên mặt máy</small>
            </div>
            <button
              type="button"
              className="desk-object-action"
              onClick={() => setCalculator(caseData.bank.transfers.map((item) => item.amount).join(" + "))}
            >
              Đặt tổng sao kê lên máy
            </button>
            <input
              id="calculator"
              value={calculator}
              onChange={(event) => setCalculator(event.target.value)}
              placeholder="120000000 + 190000000"
              className="calculator-input"
            />
            <div className="calculator-result">
              <span>KẾT QUẢ</span>
              <strong>{calculatorResult === null ? "—" : calculatorResult.toLocaleString("vi-VN")}</strong>
            </div>
            <div className="calculator-controls">
              <button type="button" onClick={() => setCalculator((current) => `${current}${current ? " + " : ""}`)}>+</button>
              <button type="button" onClick={evaluateCalculator}>=</button>
              <button type="button" onClick={() => setCalculator("")}>C</button>
            </div>
            {history.length > 0 && (
              <div className="calculator-history">
                {history.map((item, index) => <span key={`${item}-${index}`}>{item}</span>)}
              </div>
            )}
          </div>
        )}

        {activeTab === "notebook" && (
          <div className="desk-object notebook-object">
            <div className="desk-object-top">
              <span>Sổ tay điều tra</span>
              <small>Đã lưu tự động</small>
            </div>
            <textarea
              id="notes"
              value={notes}
              onChange={(event) => saveNotes(event.target.value)}
              rows={12}
              placeholder="Ghi lại manh mối, mốc thời gian, nghi vấn..."
            />
            <div className="notebook-footer">
              <button type="button" onClick={insertTimestamp}>＋ Chèn timestamp</button>
              <span>{notes.length} ký tự</span>
            </div>
          </div>
        )}

        {activeTab === "hints" && (
          <HintDrawer
  hints={caseData.hints}
  used={hintsUsed}
  slug={slug}
  onHintGiven={revealHint}
/>
        )}

        {activeTab === "verdict" && (
          !verdictUnlocked ? (
            <section className="verdict-lock-screen">
              <span>CHƯA ĐỦ ĐIỀU KIỆN CHỐT ÁN</span>
              <h3>Hoàn thành các mục điều tra để mở khóa kết luận</h3>
              <div className="verdict-checklist">
                {([
                  ["overview", "01 Mở hồ sơ / Tổng quan"],
                  ["scene", "02 Khám phá hiện trường"],
                  ["testimony", "03 Lời khai nghi phạm"],
                  ["documents", "04 Tài liệu bí mật"],
                  ["cipher", "05 Mật thư"],
                ] as [DossierFolder, string][]).map(([folder, label]) => {
                  const complete = Boolean(completedFolders?.[folder]);
                  return (
                    <button
                      key={folder}
                      type="button"
                      onClick={() => onNavigateFolder?.(folder)}
                    >
                      <i>{complete ? "✓" : " "}</i>
                      <strong>{label}</strong>
                      <small>{complete ? "ĐÃ XONG" : "CHƯA XONG · NHẢY TỚI MỤC"}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : (
            <form
              onSubmit={submitVerdict}
              className={`verdict-form verdict-sheet ${wrongStep !== null ? "is-wrong" : ""}`}
            >
              {unlockNotice && (
                <div className="verdict-unlock-notice">
                  Đủ bằng chứng — Có thể tiến hành kết luận vụ án
                </div>
              )}
              {cipherConnected && (
                <div className="cipher-verdict-link">
                  <span>Vòng lặp 05 → 04 → 06</span>
                  <strong>Mật thư đã nối trực tiếp với Trọng điểm hiện tại.</strong>
                </div>
              )}
              <div className="verdict-stepper">
                {[
                  ["1", "Chỉ định nghi phạm"],
                  ["2", "Hướng giải quyết & bằng chứng"],
                  ["3", "Tóm tắt & chốt án"],
                ].map(([number, label], index) => (
                  <div
                    key={number}
                    className={index + 1 <= verdictStep ? "is-active" : ""}
                  >
                    <span>{number}</span>
                    <small>{label}</small>
                  </div>
                ))}
              </div>

              {verdictStep === 1 && (
                <section className="verdict-step">
                  <span>Bước 1 · Chỉ định nghi phạm</span>
                  <h3>Ai là người phải chịu trách nhiệm chính?</h3>
                  <div className="suspect-choice-grid">
                    {suspects.map((suspect) => (
                      <button
                        key={suspect.id}
                        type="button"
                        className={selectedSuspectId === suspect.id ? "is-selected" : ""}
                        onClick={() => {
                          setSelectedSuspectId(suspect.id);
                          setVerdictError("");
                          setWrongStep(null);
                        }}
                      >
                        <i>{suspect.name.charAt(0)}</i>
                        <strong>{suspect.name}</strong>
                        <small>{suspect.role}</small>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {verdictStep === 2 && (
                <section className="verdict-step">
                  <span>Bước 2 · Hướng giải quyết & bằng chứng</span>
                  <h3>Chọn động cơ / hướng xử lý và bằng chứng then chốt.</h3>
                  <fieldset>
                    <legend>Hướng giải quyết / động cơ</legend>
                    {resolutionChoices.map((choice) => (
                      <label key={choice} className={selectedResolution === choice ? "is-selected" : ""}>
                        <input
                          type="radio"
                          name="resolution"
                          value={choice}
                          checked={selectedResolution === choice}
                          onChange={() => {
                            setSelectedResolution(choice);
                            setVerdictError("");
                            setWrongStep(null);
                          }}
                        />
                        <span>{choice}</span>
                      </label>
                    ))}
                  </fieldset>
                  <fieldset>
                    <legend>Bằng chứng đã thu thập</legend>
                    {pinnedClues.map((clue) => (
                      <label key={clue.id} className={selectedEvidenceId === clue.id ? "is-selected" : ""}>
                        <input
                          type="radio"
                          name="evidence"
                          value={clue.id}
                          checked={selectedEvidenceId === clue.id}
                          onChange={() => {
                            setSelectedEvidenceId(clue.id);
                            setVerdictError("");
                            setWrongStep(null);
                          }}
                        />
                        <span>
                          <strong>{clue.label}</strong>
                          <small>{clue.detail}</small>
                        </span>
                      </label>
                    ))}
                    {pinnedClues.length === 0 && (
                      <p className="verdict-empty">Chưa có bằng chứng đã ghim.</p>
                    )}
                  </fieldset>
                </section>
              )}

              {verdictStep === 3 && (
                <section className="verdict-step verdict-summary">
                  <span>Bước 3 · Tóm tắt & chốt án</span>
                  <h3>Biên bản kết luận vụ án</h3>
                  <dl>
                    <div>
                      <dt>Nghi phạm</dt>
                      <dd>{suspects.find((item) => item.id === selectedSuspectId)?.name}</dd>
                    </div>
                    <div>
                      <dt>Hướng giải quyết</dt>
                      <dd>{selectedResolution}</dd>
                    </div>
                    <div>
                      <dt>Bằng chứng</dt>
                      <dd>{pinnedClues.find((item) => item.id === selectedEvidenceId)?.label}</dd>
                    </div>
                  </dl>
                </section>
              )}

              {verdictError && (
                <p className="verdict-error">
                  {verdictError} · Sai {wrongAttempts}/3 lần
                </p>
              )}
              {storageError && <p className="verdict-error">{storageError}</p>}
              <button
                type="submit"
                className="verdict-submit"
                disabled={
                  challengeLockedOut ||
                  (verdictStep === 1 && !selectedSuspectId) ||
                  (verdictStep === 2 &&
                    (!selectedResolution || !selectedEvidenceId))
                }
              >
                {challengeLockedOut
                  ? "Đã khóa (Thử thách)"
                  : verdictStep === 1
                    ? "TIẾP THEO · CHỌN HƯỚNG GIẢI QUYẾT"
                    : verdictStep === 2
                      ? "TIẾP THEO · XEM TÓM TẮT"
                      : "XÁC NHẬN KẾT LUẬN VỤ ÁN"}
              </button>
            </form>
          )
        )}
      </div>
    </section>
  );
}
