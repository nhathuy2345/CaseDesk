"use client";

import { useEffect, useState } from "react";
import type { CaseData, Rank } from "@/data/case";
import { normalizeAnswer } from "@/data/case";
import CaseClosedReport from "./CaseClosedReport";
import HintDrawer from "./HintDrawer";

type DeskTab = "calculator" | "hints" | "verdict";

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
};

function rankForHints(count: number): Rank {
  if (count === 0) return "S";
  if (count === 1) return "A";
  if (count === 2) return "B";
  return "C";
}

function isCorrectAnswer(questionIndex: number, answer: string, caseData: CaseData) {
  const question = caseData.questions[questionIndex];
  const normalized = normalizeAnswer(answer);
  return (question.acceptedAnswers ?? []).some(
    (accepted) => normalizeAnswer(accepted) === normalized,
  );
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
  onSolved,
  onStepChange,
  onReset,
}: {
  caseData: CaseData;
  slug: string;
  interrogationHits?: number;
  onSolved?: (rank: Rank) => void;
  onStepChange?: (step: number) => void;
  onReset?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<DeskTab>("calculator");
  const [hintsUsed, setHintsUsed] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [answer, setAnswer] = useState("");
  const [wrongStep, setWrongStep] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [rank, setRank] = useState<Rank>("C");
  const [notes, setNotes] = useState("");
  const [calculator, setCalculator] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [storageError, setStorageError] = useState("");
  const [solutionVisible, setSolutionVisible] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [wrongSteps, setWrongSteps] = useState<number[]>([]);
  const [usedSolution, setUsedSolution] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [challengeMode, setChallengeMode] = useState(false);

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

  const challengeLockedOut = challengeMode && wrongAttempts >= 3 && !solved;

  useEffect(() => {
    if (solved || challengeLockedOut) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next % 10 === 0) {
          persistProgress({ elapsedSeconds: next });
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [solved, challengeLockedOut]);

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

  function revealHint() {
    const next = Math.min(hintsUsed + 1, caseData.hints.length);
    setHintsUsed(next);
    persistProgress({ hintsUsed: next });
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
    if (!isCorrectAnswer(currentStep, answer, caseData)) {
      setWrongStep(currentStep);
      const nextWrongAttempts = wrongAttempts + 1;
      const nextWrongSteps = wrongSteps.includes(currentStep)
        ? wrongSteps
        : [...wrongSteps, currentStep];
      setWrongAttempts(nextWrongAttempts);
      setWrongSteps(nextWrongSteps);
      persistProgress({
        wrongAttempts: nextWrongAttempts,
        wrongSteps: nextWrongSteps,
      });
      return;
    }
    setWrongStep(null);
    const nextStep = currentStep + 1;
    if (nextStep < caseData.questions.length) {
      setCurrentStep(nextStep);
      onStepChange?.(nextStep);
      setSolutionVisible(false);
      setAnswer("");
      persistProgress({ currentStep: nextStep });
      return;
    }
    const earnedRank = rankForHints(hintsUsed);
    setRank(earnedRank);
    setSolved(true);
    onSolved?.(earnedRank);
    persistProgress({
      solved: true,
      rank: earnedRank,
      hintsUsed,
      currentStep: nextStep,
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

  function revealSolution() {
    if (!window.confirm("Mở lời giải sẽ đánh dấu trọng điểm này là đã xem đáp án. Tiếp tục?")) {
      return;
    }
    setSolutionVisible(true);
    setUsedSolution(true);
    setHintsUsed(3);
    persistProgress({ hintsUsed: 3, usedSolution: true });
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
    setAnswer("");
    setWrongStep(null);
    setSolved(false);
    setRank("C");
    setSolutionVisible(false);
    setWrongAttempts(0);
    setWrongSteps([]);
    setUsedSolution(false);
    setElapsedSeconds(0);
    onStepChange?.(0);
    onReset?.();
  }

  function toggleChallengeMode() {
    const next = !challengeMode;
    setChallengeMode(next);
    persistProgress({ challengeMode: next });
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

  const question = caseData.questions[currentStep];
  const questionLabels = ["Tổng thiệt hại", "Động cơ", "Bằng chứng then chốt"];
  const calculatorResult = calculateTotal(calculator);
  const timerLabel = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(
    elapsedSeconds % 60,
  ).padStart(2, "0")}`;

  return (
    <section className="workbench">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#72573a]/70 bg-[#1e140d] px-3 py-2">
        <span className="font-mono text-xs text-[#ddb75f]">
          ⏱ {timerLabel} · Sai: {wrongAttempts}{challengeMode ? "/3" : ""}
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
          {challengeMode ? "Thử thách: BẬT" : "Thử thách: TẮT"}
        </button>
      </div>

      {challengeLockedOut && (
        <div className="mb-3 rounded border border-[#9e2a2b] bg-[#9e2a2b]/15 p-3 text-[#f3e6ce]">
          <strong className="block font-serif text-sm text-[#efaaa5]">
            Hồ sơ bị niêm phong (Quá 3 lần sai trong chế độ Thử thách)
          </strong>
          <p className="mt-1 font-sans text-xs text-[#cbb99c]">
            Hãy kiểm tra lại toàn bộ vật chứng và thử thách lại từ đầu để lấy Rank S.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-2.5 rounded border border-[#c9a24b] bg-[#c9a24b] px-3 py-1.5 font-sans text-xs font-semibold text-[#1e140d]"
          >
            Thử thách lại từ đầu
          </button>
        </div>
      )}
      <div className="workbench-header">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-acid">
            Bàn điều tra viên
          </div>
          <div className="mt-1 font-sans text-xs text-[#84929b]">
            Máy tính, ghi chú và kết luận vụ án
          </div>
        </div>
        <span className="workbench-live"><i /> LIVE</span>
      </div>

      <nav className="workbench-tabs" aria-label="Công cụ điều tra">
        {([
          ["calculator", "Máy tính & Ghi chú"],
          ["hints", `Gợi ý (${hintsUsed}/3)`],
          ["verdict", "Kết luận vụ án"],
        ] as [DeskTab, string][]).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={activeTab === id ? "is-active" : ""}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="workbench-body">
        {activeTab === "calculator" && (
          <div className="space-y-5">
            <div className="calculator">
              <div className="calculator-label">
                <span>Máy cộng nhanh</span>
                <button
                  type="button"
                  onClick={() => setCalculator(caseData.bank.transfers.map((item) => item.amount).join(" + "))}
                >
                  Dùng tổng sao kê
                </button>
              </div>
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

            <div className="notebook">
              <div className="notebook-label">
                <span>Sổ tay điều tra</span>
                <span>Đã lưu tự động</span>
              </div>
              <textarea
                id="notes"
                value={notes}
                onChange={(event) => saveNotes(event.target.value)}
                rows={10}
                placeholder="Ghi lại manh mối, mốc thời gian, nghi vấn..."
              />
              <div className="notebook-footer">
                <button type="button" onClick={insertTimestamp}>＋ Chèn timestamp</button>
                <span>{notes.length} ký tự</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "hints" && (
          <HintDrawer hints={caseData.hints} used={hintsUsed} onReveal={revealHint} />
        )}

        {activeTab === "verdict" && (
          <form
            onSubmit={submitVerdict}
            className={`verdict-form ${wrongStep !== null ? "is-wrong" : ""}`}
          >
            <div className="verdict-progress">
              {caseData.questions.map((item, index) => (
                <div key={item.prompt} className={index <= currentStep ? "is-active" : ""}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <small>{questionLabels[index]}</small>
                </div>
              ))}
            </div>
            <div className="verdict-question">
              <div>Câu hỏi {currentStep + 1}/3 · {questionLabels[currentStep]}</div>
              <p>{question.prompt}</p>
            </div>
            {question.type === "text" ? (
              <label>
                <span>Nhập số tiền / tổng thiệt hại</span>
                <input
                  value={answer}
                  onChange={(event) => { setAnswer(event.target.value); setWrongStep(null); }}
                  placeholder="Ví dụ: 560.000.000"
                  autoComplete="off"
                />
              </label>
            ) : (
              <fieldset>
                <legend>Chọn đáp án phù hợp</legend>
                {question.choices?.map((choice) => (
                  <label key={choice} className={answer === choice ? "is-selected" : ""}>
                    <input
                      type="radio"
                      name={`question-${currentStep}`}
                      value={choice}
                      checked={answer === choice}
                      onChange={() => { setAnswer(choice); setWrongStep(null); }}
                    />
                    <span>{choice}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {wrongStep !== null && (
              <p className="verdict-error">Câu {wrongStep + 1} chưa khớp. Hãy kiểm tra lại vật chứng.</p>
            )}
            {storageError && <p className="verdict-error">{storageError}</p>}
            <button type="button" className="solution-button" onClick={revealSolution}>
              Xem lời giải
            </button>
            {solutionVisible && (
              <div className="solution-reveal">
                <span>Lời giải trọng điểm</span>
                <strong>{question.acceptedAnswers?.[0]}</strong>
              </div>
            )}
            <button type="submit" className="verdict-submit" disabled={challengeLockedOut}>
              {challengeLockedOut ? "Đã khóa (Thử thách)" : `Xác minh ${questionLabels[currentStep]}`}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
