"use client";

import type { SuspectProfile } from "@/lib/case-adapter";

export default function SuspectElimination({
  suspects,
  onStatus,
}: {
  suspects: SuspectProfile[];
  onStatus: (id: string, status: SuspectProfile["status"]) => void;
}) {
  return (
    <section className="suspect-elimination">
      <div className="board-section-title">
        <span>Thẻ nghi phạm</span>
        <small>Kéo mảnh ghép vào thẻ để đối chiếu</small>
      </div>
      <div className="suspect-grid">
        {suspects.map((suspect) => (
          <article key={suspect.id} className="suspect-card">
            <div>
              <strong>{suspect.name}</strong>
              <span>{suspect.role}</span>
            </div>
            <select
              value={suspect.status}
              onChange={(event) =>
                onStatus(suspect.id, event.target.value as SuspectProfile["status"])
              }
              aria-label={`Trạng thái ${suspect.name}`}
            >
              <option>Đang nghi vấn</option>
              <option>Cần đối chiếu</option>
              <option>Đã loại trừ</option>
            </select>
          </article>
        ))}
      </div>
    </section>
  );
}
