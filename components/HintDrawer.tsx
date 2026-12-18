"use client";

export default function HintDrawer({
  hints,
  used,
  onReveal,
}: {
  hints: string[];
  used: number;
  onReveal: () => void;
}) {
  return (
    <aside className="hint-drawer">
      <div className="hint-drawer-heading">
        <span>Ngăn gợi ý</span>
        <small>Mở từng cấp sẽ ảnh hưởng xếp hạng</small>
      </div>
      {hints.slice(0, used).map((hint, index) => (
        <article key={hint} className="hint-level">
          <span>Cấp {index + 1}</span>
          <p>{hint}</p>
        </article>
      ))}
      {used < hints.length ? (
        <button type="button" onClick={onReveal}>
          Mở gợi ý cấp {used + 1}
        </button>
      ) : (
        <p className="hint-empty">Đã mở toàn bộ gợi ý.</p>
      )}
    </aside>
  );
}
