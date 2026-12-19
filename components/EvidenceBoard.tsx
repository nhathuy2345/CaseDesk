"use client";

import { useEffect, useMemo, useState } from "react";
import type { PuzzlePiece, SuspectProfile } from "@/lib/case-adapter";
import SuspectElimination from "./SuspectElimination";

type BoardPosition = { id: string; x: number; y: number };
type Link = { from: string; to: string };
type Hypothesis = { id: string; text: string; confidence: string };

export default function EvidenceBoard({
  pieces,
  suspects,
  slug,
  initialBoard,
}: {
  pieces: PuzzlePiece[];
  suspects: SuspectProfile[];
  slug: string;
  initialBoard?: {
    links: { id: string; fromId: string; toId: string; valid: boolean }[];
    hypotheses: Hypothesis[];
  };
}) {
  const [positions, setPositions] = useState<BoardPosition[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [hypothesis, setHypothesis] = useState("");
  const [confidence, setConfidence] = useState("Cần đối chiếu");
  const [history, setHistory] = useState<Hypothesis[]>([]);
  const [suspectProfiles, setSuspectProfiles] = useState(suspects);
  const [scale, setScale] = useState(1);
  const [linkNotice, setLinkNotice] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`casedesk-board-${slug}`);
      if (!stored) {
        if (initialBoard) {
          setLinks(
            initialBoard.links.map((link) => ({
              from: link.fromId,
              to: link.toId,
            })),
          );
          setHistory(initialBoard.hypotheses);
        }
        return;
      }
      const parsed = JSON.parse(stored) as {
        positions?: BoardPosition[];
        links?: Link[];
        history?: Hypothesis[];
      };
      setPositions(parsed.positions ?? []);
      setLinks(parsed.links ?? []);
      setHistory(parsed.history ?? []);
    } catch {
      // Lỗi lưu bảng điều tra được hiển thị bằng trạng thái giao diện mặc định.
    }
  }, [slug, initialBoard]);

  const pieceMap = useMemo(
    () => new Map(pieces.map((piece) => [piece.id, piece])),
    [pieces],
  );

  function persist(next: {
    positions?: BoardPosition[];
    links?: Link[];
    history?: Hypothesis[];
  }) {
    try {
      localStorage.setItem(
        `casedesk-board-${slug}`,
        JSON.stringify({
          positions: next.positions ?? positions,
          links: next.links ?? links,
          history: next.history ?? history,
        }),
      );
    } catch {
      // Giữ trạng thái trong phiên nếu trình duyệt không cho phép lưu.
    }
  }

  function dropPiece(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/piece-id");
    if (!id) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(7, Math.min(93, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(90, ((event.clientY - rect.top) / rect.height) * 100));
    const next = [
      ...positions.filter((position) => position.id !== id),
      { id, x, y },
    ];
    setPositions(next);
    persist({ positions: next });
  }

  function connect(id: string) {
    if (!selected) {
      setSelected(id);
      return;
    }
    if (selected === id) {
      setSelected(null);
      return;
    }
    const duplicate = links.some(
      (link) =>
        (link.from === selected && link.to === id) ||
        (link.from === id && link.to === selected),
    );
    if (duplicate) {
      setSelected(null);
      return;
    }
    const next = [...links, { from: selected, to: id }];
    const fromPiece = pieceMap.get(selected);
    const toPiece = pieceMap.get(id);
    if (fromPiece && toPiece) {
      if (fromPiece.kind !== toPiece.kind) {
        setLinkNotice(
          `Điểm mâu thuẫn hợp lệ: Đã nối "${fromPiece.label}" (${fromPiece.source}) với "${toPiece.label}" (${toPiece.source}).`,
        );
      } else {
        setLinkNotice(
          `Đã nối hai manh mối cùng nguồn (${fromPiece.source}). Hãy thử nối chéo giữa Lời khai, Polaroid, Sao kê hoặc Tài liệu để tìm mâu thuẫn!`,
        );
      }
    }
    setLinks(next);
    setSelected(null);
    persist({ links: next });
  }

  const contradictionCount = useMemo(() => {
    return links.filter((link) => {
      const a = pieceMap.get(link.from);
      const b = pieceMap.get(link.to);
      return a && b && a.kind !== b.kind;
    }).length;
  }, [links, pieceMap]);

  function saveHypothesis() {
    if (!hypothesis.trim()) return;
    const next = [
      { id: `${Date.now()}`, text: hypothesis.trim(), confidence },
      ...history,
    ];
    setHistory(next);
    setHypothesis("");
    persist({ history: next });
  }

  function setSuspectStatus(id: string, status: SuspectProfile["status"]) {
    setSuspectProfiles((current) =>
      current.map((suspect) => (suspect.id === id ? { ...suspect, status } : suspect)),
    );
  }

  return (
    <section className="evidence-board dossier-page">
      <div className="dossier-page-heading board-heading">
        <div>
          <span>Bảng điều tra / Corkboard</span>
          <h2>Ghép bằng chứng & tạo giả thuyết</h2>
        </div>
        <div className="board-zoom">
          <button type="button" onClick={() => setScale((current) => Math.max(.8, current - .1))}>−</button>
          <span>{Math.round(scale * 100)}%</span>
          <button type="button" onClick={() => setScale((current) => Math.min(1.2, current + .1))}>＋</button>
        </div>
        <span className="rounded border border-[#c9a24b]/60 bg-[#2b1d14] px-3 py-1.5 font-mono text-[11px] text-[#ddb75f]">
          Mâu thuẫn đối chiếu: {contradictionCount}
        </span>
        <button
          type="button"
          className="board-clear-links"
          onClick={() => {
            setLinks([]);
            setLinkNotice("");
            persist({ links: [] });
          }}
        >
          Xóa liên kết
        </button>
      </div>

      {linkNotice && (
        <div className="mb-3 rounded border border-[#c9a24b]/60 bg-[#c9a24b]/10 px-4 py-2.5 font-sans text-xs text-[#f3e6ce]">
          {linkNotice}
        </div>
      )}

      <div className="board-layout">
        <aside className="piece-tray">
          <div className="board-section-title">
            <span>Mảnh ghép</span>
            <small>Kéo lên bảng</small>
          </div>
          {pieces.map((piece, index) => (
            <div
              key={`${piece.id}-${index}`}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData("text/piece-id", piece.id);
                event.dataTransfer.effectAllowed = "move";
              }}
              className="piece-card"
            >
              <span>{piece.source}</span>
              <strong>{piece.label}</strong>
              <p>{piece.detail}</p>
            </div>
          ))}
        </aside>

        <div
          className="corkboard"
          onDragOver={(event) => event.preventDefault()}
          onDrop={dropPiece}
          style={{ "--board-scale": scale } as React.CSSProperties}
        >
          <svg className="red-thread" viewBox="0 0 100 100" preserveAspectRatio="none">
            {links.map((link, index) => {
              const from = positions.find((position) => position.id === link.from);
              const to = positions.find((position) => position.id === link.to);
              if (!from || !to) return null;
              return (
                <line
                  key={`${link.from}-${link.to}-${index}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={
                    pieceMap.get(link.from)?.kind !== pieceMap.get(link.to)?.kind
                      ? "#ddb75f"
                      : undefined
                  }
                  strokeDasharray={
                    pieceMap.get(link.from)?.kind !== pieceMap.get(link.to)?.kind
                      ? "1.5 1"
                      : undefined
                  }
                />
              );
            })}
          </svg>
          {positions.map((position) => {
            const piece = pieceMap.get(position.id);
            if (!piece) return null;
            return (
              <button
                key={position.id}
                type="button"
                className={`board-piece ${selected === position.id ? "is-selected" : ""}`}
                style={{ left: `${position.x}%`, top: `${position.y}%` }}
                onClick={() => connect(position.id)}
              >
                <i aria-hidden="true" />
                <span>{piece.source}</span>
                <strong>{piece.label}</strong>
                <small>{piece.detail}</small>
              </button>
            );
          })}
          {positions.length === 0 && (
            <p className="board-empty">
              Kéo mảnh ghép từ ngăn trái vào bảng. Nhấn hai thẻ để nối dây chỉ đỏ.
            </p>
          )}
        </div>
      </div>

      <SuspectElimination suspects={suspectProfiles} onStatus={setSuspectStatus} />

      <section className="hypothesis-section">
        <div className="board-section-title">
          <span>Giả thuyết điều tra</span>
          <small>Mọi giả thuyết đều được lưu lại</small>
        </div>
        <div className="hypothesis-form">
          <textarea
            value={hypothesis}
            onChange={(event) => setHypothesis(event.target.value)}
            placeholder="Viết giả thuyết của bạn..."
          />
          <select value={confidence} onChange={(event) => setConfidence(event.target.value)}>
            <option>Cần đối chiếu</option>
            <option>Có khả năng cao</option>
            <option>Chưa chắc chắn</option>
          </select>
          <button type="button" onClick={saveHypothesis}>Lưu giả thuyết</button>
        </div>
        <div className="hypothesis-history">
          {history.map((item) => (
            <article key={item.id}>
              <span>{item.confidence}</span>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
