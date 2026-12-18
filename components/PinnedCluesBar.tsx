"use client";

import { useState } from "react";
import type { Clue } from "@/data/case";

export default function PinnedCluesBar({
  clues,
  onRemove,
}: {
  clues: Clue[];
  onRemove: (id: string) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <section className="pinned-clues-bar">
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 overflow-x-auto">
        <div className="pin-bar-title">
          <span aria-hidden="true">⌖</span>
          <span>Dải ghim manh mối</span>
          <strong>{clues.length}</strong>
        </div>
        {clues.length === 0 ? (
          <div className="pin-placeholder">
            <span>Chưa có manh mối nào được ghim</span>
            <span>Nhấn “＋ GHIM” trên tin nhắn hoặc vật chứng để thêm.</span>
          </div>
        ) : (
          clues.map((clue) => {
            const expanded = activeId === clue.id;
            return (
              <div key={clue.id} className={`pin-chip ${expanded ? "is-expanded" : ""}`}>
                <button
                  type="button"
                  onClick={() => setActiveId(expanded ? null : clue.id)}
                  title="Xem nhanh manh mối"
                  className="text-left"
                >
                  <span className="block font-mono text-[9px] uppercase tracking-widest text-acid">
                    {clue.label}
                  </span>
                  <span className="mt-1 block max-w-[260px] truncate font-sans text-xs text-[#d7dee2]">
                    {clue.detail}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(clue.id)}
                  title="Bỏ ghim"
                  className="pin-chip-remove"
                  aria-label={`Bỏ ghim ${clue.label}`}
                >
                  ×
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
