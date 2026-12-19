"use client";

import { useEffect, useMemo, useState } from "react";
import type { CaseData, Clue } from "@/data/case";
import { adaptCaseToSuspects } from "@/lib/case-adapter";
import { playPinClick, playStampThud } from "@/lib/detective-audio";

type InterrogationEntry = {
  id: string;
  suspectName: string;
  clueLabel: string;
  clueId: string;
  hit: boolean;
  response: string;
};

type TestimonyStatus = "CHƯA KIỂM TRA" | "ĐANG CHẤT VẤN" | "ĐÃ PHÁT HIỆN MÂU THUẪN";

const crackTargets = [
  { id: "time", label: "Sơ hở thời gian", detail: "Lời khai không khớp với mốc giờ." },
  { id: "money", label: "Sơ hở dòng tiền", detail: "Phản ứng khác với giao dịch đã ghi." },
  { id: "science", label: "Sơ hở khoa học", detail: "Bằng chứng khoa học bác bỏ lời nói." },
];

function targetForClue(clueId: string): string {
  if (clueId.includes("bank") || clueId.includes("ledger") || clueId.includes("money")) {
    return "money";
  }
  if (
    clueId.includes("document") ||
    clueId.includes("dna") ||
    clueId.includes("cipher")
  ) {
    return "science";
  }
  return "time";
}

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
  const [interrogationLog, setInterrogationLog] = useState<InterrogationEntry[]>([]);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [activeTestimonyId, setActiveTestimonyId] = useState<string | null>(null);
  const [contradictedTestimonyIds, setContradictedTestimonyIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`casedesk-interrogations-${slug}`);
      if (stored) {
        const parsed = JSON.parse(stored) as InterrogationEntry[];
        setInterrogationLog(parsed);
        onInterrogateHit?.(parsed.filter((item) => item.hit).length);
        setContradictedTestimonyIds(
          parsed
            .filter(
              (item) =>
                item.hit && item.clueId.startsWith("testimony-"),
            )
            .map((item) => item.clueId),
        );
      }
      const storedWrong = localStorage.getItem(
        `casedesk-interrogation-wrong-${slug}`,
      );
      setWrongAttempts(storedWrong ? Number(storedWrong) || 0 : 0);
    } catch {
      // Giữ trạng thái trong phiên nếu trình duyệt chặn storage.
    }
  }, [slug, onInterrogateHit]);

  useEffect(() => {
    if (pinned.length > 0 && !pinned.some((c) => c.id === selectedClueId)) {
      setSelectedClueId(pinned[0].id);
    }
  }, [pinned, selectedClueId]);

  const hitCount = interrogationLog.filter((item) => item.hit).length;
  const readinessPercent = Math.min(100, (pinned.length / 3) * 100);
  const crackPercent = Math.min(100, (hitCount / 3) * 100);
  const reliability = Math.max(0, 100 - wrongAttempts * 20);
  const canInterrogate = Boolean(selectedSuspectId && selectedClueId);

  const crackedTargets = useMemo(() => {
    const hitIds = interrogationLog
      .filter((item) => item.hit)
      .map((item) => targetForClue(item.clueId));
    return new Set(hitIds);
  }, [interrogationLog]);

  function handleInterrogate() {
    const suspect = suspects.find((s) => s.id === selectedSuspectId);
    const clue = pinned.find((c) => c.id === selectedClueId);
    if (!suspect || !clue) return;

    setActiveTestimonyId(
      clue.id.startsWith("testimony-") ? clue.id : null,
    );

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
        (keyClueIds.has(clue.id) ||
          clue.id.startsWith("scene-") ||
          clue.id.startsWith("cipher-") ||
          clue.id.startsWith("testimony-")));

    let response: string;
    if (customReaction) {
      response = customReaction.reaction;
      if (
        customReaction.bonusClue &&
        !pinned.some((p) => p.id === customReaction.bonusClue!.id)
      ) {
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
      if (clue.id.startsWith("testimony-")) {
        setContradictedTestimonyIds((current) =>
          current.includes(clue.id) ? current : [...current, clue.id],
        );
      }
    } else {
      playPinClick();
      const nextWrong = Math.min(3, wrongAttempts + 1);
      setWrongAttempts(nextWrong);
      try {
        localStorage.setItem(
          `casedesk-interrogation-wrong-${slug}`,
          String(nextWrong),
        );
      } catch {
        // Giữ trạng thái trong phiên hiện tại.
      }
    }

    const entry: InterrogationEntry = {
      id: `${suspect.id}-${clue.id}-${Date.now()}`,
      suspectName: suspect.name,
      clueLabel: clue.label,
      clueId: clue.id,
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

    window.setTimeout(() => setActiveTestimonyId(null), 650);
  }

  function statusForTestimony(index: number): TestimonyStatus {
    const id = `testimony-${index}`;
    if (contradictedTestimonyIds.includes(id)) {
      return "ĐÃ PHÁT HIỆN MÂU THUẪN";
    }
    if (activeTestimonyId === id) return "ĐANG CHẤT VẤN";
    return "CHƯA KIỂM TRA";
  }

  function pinTestimony(entry: (typeof caseData.chat.entries)[number], index: number) {
    const id = `testimony-${index}`;
    setActiveTestimonyId(id);
    setSelectedClueId(id);
    onPin({
      id,
      label: `Lời khai ${String(index + 1).padStart(2, "0")}`,
      detail: entry.text,
    });
  }

  return (
    <section className="testimony dossier-page">
      <div className="dossier-page-heading">
        <span>Biên bản hỏi cung / Bản sao</span>
        <h2>Lời khai &amp; điểm mâu thuẫn</h2>
      </div>

      <div className="interrogation-room">
        <div className="interrogation-room-heading">
          <div>
            <span>PHÒNG CHẤT VẤN TRỰC TIẾP</span>
            <strong>Bằng chứng đối chiếu</strong>
          </div>
          <span className="interrogation-wrong">
            Sai {wrongAttempts}/3 lần · Độ tin cậy {reliability}%
          </span>
        </div>

        <div className="interrogation-progress-grid">
          <div>
            <div className="interrogation-progress-label">
              <span>Độ sẵn sàng vật chứng</span>
              <strong>{pinned.length}/3 đã ghim</strong>
            </div>
            <div className="interrogation-progress-track">
              <i style={{ width: `${readinessPercent}%` }} />
            </div>
            {pinned.length === 0 && (
              <small>Cần ghim ít nhất 1 vật chứng mâu thuẫn ở mục 02/04.</small>
            )}
          </div>
          <div>
            <div className="interrogation-progress-label">
              <span>Tiến độ bẻ gãy lời khai</span>
              <strong>{hitCount}/3 sơ hở</strong>
            </div>
            <div className="interrogation-progress-track is-crack">
              <i style={{ width: `${crackPercent}%` }} />
            </div>
            <small>Chất vấn đúng để tăng thanh áp lực.</small>
          </div>
        </div>

        <div className="interrogation-controls">
          <label>
            <span>Đối tượng chất vấn</span>
            <select
              value={selectedSuspectId}
              onChange={(event) => setSelectedSuspectId(event.target.value)}
            >
              {suspects.map((suspect) => (
                <option key={suspect.id} value={suspect.id}>
                  {suspect.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Vật chứng đã ghim</span>
            <select
              value={selectedClueId}
              onChange={(event) => setSelectedClueId(event.target.value)}
              disabled={pinned.length === 0}
            >
              {pinned.length === 0 && <option value="">Chưa có vật chứng</option>}
              {pinned.map((clue) => (
                <option key={clue.id} value={clue.id}>
                  {clue.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={handleInterrogate}
            disabled={!canInterrogate}
            title={
              canInterrogate
                ? "Đưa vật chứng lên bàn chất vấn"
                : "Chọn vật chứng đối chiếu để chất vấn"
            }
          >
            Đưa ra chất vấn
          </button>
        </div>

        {interrogationLog.length > 0 && (
          <div className="interrogation-reactions">
            {interrogationLog.slice(0, 2).map((item) => (
              <article key={item.id} className={item.hit ? "is-hit" : ""}>
                <div>
                  <span>{item.suspectName} · {item.clueLabel}</span>
                  <strong>{item.hit ? "LỘ MÂU THUẪN" : "CHƯA ĐỦ SỨC ÉP"}</strong>
                </div>
                <p>{item.response}</p>
              </article>
            ))}
          </div>
        )}

        <div className="crack-checklist">
          <span>Lộ trình sơ hở</span>
          <div>
            {crackTargets.map((target, index) => {
              const cracked = crackedTargets.has(target.id);
              return (
                <article key={target.id} className={cracked ? "is-cracked" : ""}>
                  <i>{cracked ? "✓" : "?"}</i>
                  <div>
                    <strong>Sơ hở #{index + 1} · {target.label}</strong>
                    <p>{cracked ? target.detail : "Chưa phát hiện — cần vật chứng phù hợp."}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      <div className="testimony-grid">
        {caseData.chat.entries.map((entry, index) => {
          const status = statusForTestimony(index);
          return (
            <article
              key={`${entry.time}-${index}`}
              className={`testimony-card testimony-status-${status === "ĐANG CHẤT VẤN" ? "active" : status === "ĐÃ PHÁT HIỆN MÂU THUẪN" ? "hit" : "idle"}`}
            >
              <div className="testimony-meta">
                <span>{entry.side === "them" ? "Đối tượng" : "Bà Lan"}</span>
                <time>{entry.time}</time>
              </div>
              <em>{status}</em>
              <p className={status === "ĐÃ PHÁT HIỆN MÂU THUẪN" ? "is-contradicted" : ""}>
                {entry.text}
              </p>
              <button type="button" onClick={() => pinTestimony(entry, index)}>
                {status === "ĐÃ PHÁT HIỆN MÂU THUẪN"
                  ? "Đã bẻ gãy lời khai"
                  : "Đánh dấu & đưa vào chất vấn"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
