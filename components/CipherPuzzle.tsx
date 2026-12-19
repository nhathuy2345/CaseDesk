"use client";

import { useEffect, useMemo, useState } from "react";
import type { CaseData, Clue } from "@/data/case";

export default function CipherPuzzle({
  caseData,
  slug,
  onUnlock,
}: {
  caseData: CaseData;
  slug: string;
  onUnlock: (clue: Clue) => void;
}) {
  const [answer, setAnswer] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [keyInput, setKeyInput] = useState("");
  const [keyDiscovered, setKeyDiscovered] = useState(false);
  const [keyError, setKeyError] = useState(false);
  const [revealedSources, setRevealedSources] = useState<string[]>([]);
  const puzzle = caseData.cipherPuzzle ?? {
    type: "CAESAR" as const,
    puzzleData: "DGI",
    answer: "ADN",
    rewardCluePieceId: caseData.document.clue.id,
    hints: [
      "Dịch ngược bảng chữ cái.",
      "Mỗi ký tự đã dịch sang phải 3 vị trí.",
      "Từ khóa là một xét nghiệm khoa học.",
    ] as [string, string, string],
  };
  const shiftKey = Math.max(1, caseData.questions.length);
  const codePin = caseData.code.match(/(\d{4})$/)?.[1];
  const dateMatch = caseData.summary.match(/(\d{1,2})\/(\d{4})/);
  const unlockPin =
    codePin ??
    (dateMatch
      ? `${dateMatch[1].padStart(2, "0")}${dateMatch[2].slice(-2)}`
      : "2022");

  const evidenceSources = useMemo(
    () => [
      {
        id: "01",
        label: "Mục 01 · Tổng quan",
        clue: "Số trọng điểm điều tra",
        value: String(caseData.questions.length),
      },
      {
        id: "02",
        label: "Mục 02 · Hiện trường",
        clue: "Số dòng chuyển khoản",
        value: String(caseData.bank.transfers.length),
      },
      {
        id: "03",
        label: "Mục 03 · Lời khai",
        clue: "Số lời khai từ đối tượng",
        value: String(
          caseData.chat.entries.filter((entry) => entry.side === "them").length,
        ),
      },
    ],
    [caseData],
  );
  const cipherHints = useMemo(
    () =>
      puzzle.hints.map((hint, index) =>
        index === 1
          ? "Chìa khóa được tìm bằng cách đối chiếu các nguồn bằng chứng."
          : hint,
      ),
    [puzzle.hints],
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`casedesk-cipher-${slug}`);
      const storedKey = localStorage.getItem(`casedesk-cipher-key-${slug}`);
      if (storedKey === String(shiftKey)) setKeyDiscovered(true);
      if (stored) {
        const parsed = JSON.parse(stored) as {
          answer?: string;
          keyDiscovered?: boolean;
        };
        if (
          parsed.answer?.trim().toUpperCase() ===
          puzzle.answer.trim().toUpperCase()
        ) {
          setUnlocked(true);
          setKeyDiscovered(Boolean(parsed.keyDiscovered));
        }
      }
    } catch {
      // Giữ trạng thái mặc định nếu trình duyệt chặn storage.
    }
  }, [slug, puzzle.answer]);

  function discoverKey() {
    if (keyInput.trim() === String(shiftKey)) {
      setKeyDiscovered(true);
      setKeyError(false);
      try {
        localStorage.setItem(
          `casedesk-cipher-key-${slug}`,
          String(shiftKey),
        );
      } catch {
        // Giữ trạng thái trong phiên hiện tại.
      }
    } else {
      setKeyError(true);
    }
  }

  function solve() {
    if (!keyDiscovered) {
      setKeyError(true);
      return;
    }
    if (
      answer.trim().toUpperCase() ===
      puzzle.answer.trim().toUpperCase()
    ) {
      setUnlocked(true);
      setError(false);
      try {
        localStorage.setItem(
          `casedesk-cipher-${slug}`,
          JSON.stringify({
            answer: puzzle.answer.trim().toUpperCase(),
            keyDiscovered: true,
            unlockPin,
          }),
        );
        const storedLocks = localStorage.getItem(
          `casedesk-doc-locks-${slug}`,
        );
        const locks = storedLocks
          ? (JSON.parse(storedLocks) as Record<string, boolean>)
          : {};
        localStorage.setItem(
          `casedesk-doc-locks-${slug}`,
          JSON.stringify({
            ...locks,
            twoStepPinPassed: true,
            twoStepConfirmed: true,
          }),
        );
      } catch {
        // Giữ trạng thái trong phiên hiện tại.
      }
      onUnlock({
        id: `cipher-unlocked-${slug}`,
        label: "Mật thư đã giải",
        detail: `Từ khóa ${puzzle.answer} · PIN giải niêm phong ${unlockPin}`,
      });
    } else {
      setError(true);
    }
  }

  return (
    <section className="cipher-puzzle dossier-page">
      <div className="dossier-page-heading">
        <span>Mật thư / Tệp 05</span>
        <h2>
          {puzzle.type === "CAESAR"
            ? "Giải mã Caesar"
            : puzzle.type === "NUMBER_LOCK"
              ? "Mở khóa số"
              : "Ghép mảnh mật thư"}
        </h2>
      </div>
      <div className="cipher-sheet">
        <div className="cipher-code">{puzzle.puzzleData}</div>
        <div className="cipher-origin">
          <span>Nguồn gốc mật thư</span>
          <p>
            Thu giữ từ tin nhắn đã xóa / mặt sau tờ hóa đơn ở mục 02.
            Chìa khóa dịch được tìm từ lời khai mâu thuẫn tại mục 03.
          </p>
        </div>

        <div className="cipher-source-grid">
          {evidenceSources.map((source) => {
            const revealed = revealedSources.includes(source.id);
            return (
              <button
                key={source.id}
                type="button"
                className={revealed ? "is-revealed" : ""}
                onClick={() =>
                  setRevealedSources((current) =>
                    current.includes(source.id)
                      ? current
                      : [...current, source.id],
                  )
                }
              >
                <span>{source.id} · {source.label}</span>
                <strong>
                  {revealed ? `${source.clue}: ${source.value}` : "Bấm để soi nguồn"}
                </strong>
              </button>
            );
          })}
        </div>

        <div className="cipher-key-gate">
          <div>
            <span>Shift Key</span>
            <small>Tìm con số khóa từ các nguồn bằng chứng trên.</small>
          </div>
          <div>
            <input
              value={keyInput}
              onChange={(event) => {
                setKeyInput(event.target.value.replace(/\D/g, "").slice(0, 2));
                setKeyError(false);
              }}
              inputMode="numeric"
              maxLength={2}
              placeholder="??"
              aria-label="Shift Key"
              disabled={keyDiscovered}
            />
            <button type="button" onClick={discoverKey} disabled={keyDiscovered}>
              {keyDiscovered ? "Đã xác nhận khóa" : "Xác nhận khóa"}
            </button>
          </div>
          {keyError && (
            <p>Chìa khóa chưa khớp. Hãy soi lại mục 01, 02 hoặc 03.</p>
          )}
        </div>

        <div className="cipher-controls">
          <input
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value);
              setError(false);
            }}
            placeholder={
              puzzle.type === "NUMBER_LOCK"
                ? "Nhập khóa số..."
                : "Nhập từ đã giải..."
            }
            aria-label="Đáp án mật thư"
            disabled={!keyDiscovered}
          />
          <button type="button" onClick={solve} disabled={!keyDiscovered}>
            Giải mã
          </button>
        </div>
        {error && <p className="cipher-error">Chưa khớp. Hãy thử dịch ngược bảng chữ cái.</p>}
        {hintLevel > 0 && (
          <div className="cipher-hints">
            {cipherHints.slice(0, hintLevel).map((hint, index) => (
              <p key={`${hint}-${index}`}>
                Gợi ý {index + 1}: {hint}
              </p>
            ))}
          </div>
        )}
        {hintLevel < cipherHints.length && (
          <button
            type="button"
            className="cipher-hint-button"
            onClick={() => setHintLevel((level) => level + 1)}
          >
            Mở gợi ý {hintLevel + 1}
          </button>
        )}
        {unlocked && (
          <div className="cipher-reveal">
            <span>Mật thư đã giải · Vòng lặp điều tra hoàn tất</span>
            <strong>{puzzle.answer}</strong>
            <small>
              Mã PIN giải niêm phong 04: {unlockPin}
            </small>
            <small>
              Thẻ manh mối mới đã được ghim lên 06 Bảng điều tra.
            </small>
          </div>
        )}
      </div>
    </section>
  );
}
