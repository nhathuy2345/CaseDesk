"use client";

import { useEffect, useMemo, useState } from "react";
import type { CaseData, Clue } from "@/data/case";
import { adaptCaseToSuspects } from "@/lib/case-adapter";
import { playPinClick, playStampThud } from "@/lib/detective-audio";

export default function SuspectTestimony({
  caseData,
  pinned,
  slug,
  onPin,
  onInterrogateHit,
}: {
  caseData: CaseData;
  pinned: Clue[];
  slug: string;
  onPin: (clue: Clue) => void;
  onInterrogateHit?: (count: number) => void;
}) {
  const suspects = useMemo(() => adaptCaseToSuspects(caseData), [caseData]);
  const [selectedSuspectId, setSelectedSuspectId] = useState(
    suspects[0]?.id ?? "moi-gioi",
  );
  const [selectedClueId, setSelectedClueId] = useState("");
  const [interrogationLog, setInterrogationLog] = useState<
    { id: string; suspectName: string; clueLabel: string; hit: boolean; response: string }[]
  >([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`casedesk-interrogations-${slug}`);
      if (stored) {
        const parsed = JSON.parse(stored) as typeof interrogationLog;
        setInterrogationLog(parsed);
        onInterrogateHit?.(parsed.filter((item) => item.hit).length);
      }
    } catch {
      // Bỏ qua lỗi đọc localStorage nếu trình duyệt hạn chế.
    }
  }, [slug, onInterrogateHit]);

  useEffect(() => {
    if (pinned.length > 0 && !pinned.some((c) => c.id === selectedClueId)) {
      setSelectedClueId(pinned[0].id);
    }
  }, [pinned, selectedClueId]);

  function handleInterrogate() {
    const suspect = suspects.find((s) => s.id === selectedSuspectId);
    const clue = pinned.find((c) => c.id === selectedClueId);
    if (!suspect || !clue) return;

    const keyClueIds = new Set([
      caseData.polaroid.clue.id,
      caseData.bank.clue.id,
      caseData.document.clue.id,
      caseData.cipherPuzzle?.rewardCluePieceId ?? "",
    ]);

    const customReaction = caseData.interrogations?.find(
      (item) =>
        item.clueId === clue.id &&
        (!item.suspectId || item.suspectId === suspect.id),
    );

    const isContradiction =
      Boolean(customReaction) ||
      (suspect.id === "moi-gioi" &&
        (keyClueIds.has(clue.id) || clue.id.startsWith("scene-") || clue.id.startsWith("cipher-")));

    let response: string;
    if (customReaction) {
      response = customReaction.reaction;
      if (customReaction.bonusClue && !pinned.some((p) => p.id === customReaction.bonusClue!.id)) {
        onPin(customReaction.bonusClue);
        response += ` (Đã mở khóa & tự động ghim manh mối phụ: "${customReaction.bonusClue.label}")`;
      }
    } else if (isContradiction) {
      response = `Phản ứng bất ngờ! Khi đối chiếu "${clue.label}", ${suspect.name} lúng túng đổi lời khai: "${caseData.document.preliminaryConclusion}"`;
      const bonusId = `interrogate-bonus-${clue.id}`;
      if (!pinned.some((p) => p.id === bonusId)) {
        onPin({
          id: bonusId,
          label: `Sơ hở chất vấn: ${clue.label}`,
          detail: `${suspect.name} lúng túng khi đối chiếu "${clue.label}" — xác nhận mâu thuẫn với lời khai ban đầu.`,
        });
      }
    } else if (suspect.id === "ba-lan") {
      response = `${suspect.name} xác nhận chi tiết "${clue.label}" trùng khớp với những gì đã trình báo và không có dấu hiệu che giấu.`;
    } else {
      response = `${suspect.name} vẫn giữ nguyên lời khai trước "${clue.label}". Hãy thử ghim vật chứng từ Polaroid, Sao kê hoặc Tài liệu mật để chất vấn.`;
    }

    if (isContradiction) {
      playStampThud();
    } else {
      playPinClick();
    }

    const entry = {
      id: `${suspect.id}-${clue.id}-${Date.now()}`,
      suspectName: suspect.name,
      clueLabel: clue.label,
      hit: isContradiction,
      response,
    };

    const next = [entry, ...interrogationLog].slice(0, 6);
    setInterrogationLog(next);
    onInterrogateHit?.(next.filter((item) => item.hit).length);
    try {
      localStorage.setItem(`casedesk-interrogations-${slug}`, JSON.stringify(next));
    } catch {
      // Giữ log trong state phiên hiện tại.
    }
  }

  return (
    <section className="testimony dossier-page">
      <div className="dossier-page-heading">
        <span>Biên bản hỏi cung / Bản sao</span>
        <h2>Lời khai &amp; điểm mâu thuẫn</h2>
      </div>

      <div className="mb-6 rounded border border-[#9b8058] bg-[#e5d4b0]/90 p-4 text-[#2a1b12]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#9b8058]/60 pb-2.5">
          <strong className="font-serif text-base font-semibold">
            Phòng chất vấn trực tiếp bằng vật chứng
          </strong>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#6d502e]">
            Đã phát hiện {interrogationLog.filter((i) => i.hit).length} sơ hở
          </span>
        </div>

        {pinned.length === 0 ? (
          <p className="mt-3 font-sans text-sm text-[#5b4531]">
            Bạn chưa ghim manh mối nào. Hãy ghim ít nhất 1 vật chứng (ở Hiện trường,
            Polaroid, Sao kê hoặc Tài liệu mật) để mang vào chất vấn nghi phạm.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#6d502e]">
                Đối tượng chất vấn
              </span>
              <select
                value={selectedSuspectId}
                onChange={(e) => setSelectedSuspectId(e.target.value)}
                className="rounded border border-[#8a6b47] bg-[#efe3c8] px-3 py-2 font-sans text-sm text-[#2a1b12]"
              >
                {suspects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#6d502e]">
                Vật chứng đã ghim
              </span>
              <select
                value={selectedClueId}
                onChange={(e) => setSelectedClueId(e.target.value)}
                className="rounded border border-[#8a6b47] bg-[#efe3c8] px-3 py-2 font-sans text-sm text-[#2a1b12]"
              >
                {pinned.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleInterrogate}
              className="self-end rounded border border-[#2a1b12] bg-[#2a1b12] px-4 py-2 font-sans text-sm font-semibold text-[#f3e6ce] hover:bg-[#9e2a2b] hover:border-[#9e2a2b]"
            >
              Đưa ra chất vấn
            </button>
          </div>
        )}

        {interrogationLog.length > 0 && (
          <div className="mt-4 space-y-2">
            {interrogationLog.map((item) => (
              <div
                key={item.id}
                className={`rounded border p-3 font-sans text-sm ${
                  item.hit
                    ? "border-[#9e2a2b] bg-[#9e2a2b]/10 text-[#2a1b12]"
                    : "border-[#9b8058]/70 bg-[#efe3c8]/70 text-[#4a3525]"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                  <span>
                    {item.suspectName} · {item.clueLabel}
                  </span>
                  <span className={item.hit ? "font-bold text-[#9e2a2b]" : ""}>
                    {item.hit ? "Lộ mâu thuẫn!" : "Chưa đủ sức ép"}
                  </span>
                </div>
                <p className="mt-1 leading-relaxed">{item.response}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="testimony-grid">
        {caseData.chat.entries.map((entry, index) => (
          <article key={`${entry.time}-${index}`} className="testimony-card">
            <div className="testimony-meta">
              <span>{entry.side === "them" ? "Đối tượng" : "Bà Lan"}</span>
              <time>{entry.time}</time>
            </div>
            <p>{entry.text}</p>
            <button
              type="button"
              onClick={() =>
                onPin({
                  id: `testimony-${index}`,
                  label: `Lời khai ${String(index + 1).padStart(2, "0")}`,
                  detail: entry.text,
                })
              }
            >
              Đánh dấu mâu thuẫn / Ghim
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
