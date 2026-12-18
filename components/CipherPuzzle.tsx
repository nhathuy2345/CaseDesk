"use client";

import { useState } from "react";
import type { CaseData, Clue } from "@/data/case";

export default function CipherPuzzle({
  caseData,
  onUnlock,
}: {
  caseData: CaseData;
  onUnlock: (clue: Clue) => void;
}) {
  const [answer, setAnswer] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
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
  const rewardPiece =
    caseData.cipherPuzzle?.rewardCluePieceId === caseData.document.clue.id
      ? caseData.document.clue
      : {
          id: puzzle.rewardCluePieceId,
          label: "Mảnh ghép mật thư",
          detail: "Mảnh ghép nhận được sau khi giải mật thư.",
        };

  function solve() {
    if (
      answer.trim().toUpperCase() ===
      puzzle.answer.trim().toUpperCase()
    ) {
      setUnlocked(true);
      setError(false);
      onUnlock(rewardPiece);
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
        <p>
          {puzzle.type === "CAESAR"
            ? "Dịch ký tự theo quy tắc Caesar được ghi trong dữ liệu vụ án."
            : puzzle.type === "NUMBER_LOCK"
              ? "Nhập chuỗi khóa số để mở mật thư."
              : "Ghép các ký hiệu hoặc mảnh dữ liệu để tìm đáp án."}
        </p>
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
          />
          <button type="button" onClick={solve}>Giải mã</button>
        </div>
        {error && <p className="cipher-error">Chưa khớp. Hãy thử dịch ngược bảng chữ cái.</p>}
        {hintLevel > 0 && (
          <div className="cipher-hints">
            {puzzle.hints.slice(0, hintLevel).map((hint, index) => (
              <p key={`${hint}-${index}`}>
                Gợi ý {index + 1}: {hint}
              </p>
            ))}
          </div>
        )}
        {hintLevel < puzzle.hints.length && (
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
            <span>Nội dung bí mật đã mở</span>
            <strong>{puzzle.answer}</strong>
            <small>
              Mảnh ghép {rewardPiece.label} đã được ghim lên bảng điều tra.
            </small>
          </div>
        )}
      </div>
    </section>
  );
}
