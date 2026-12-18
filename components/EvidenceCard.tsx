import type { ReactNode } from "react";

export default function EvidenceCard({
  number,
  title,
  source,
  children,
}: {
  number: string;
  title: string;
  source: string;
  children: ReactNode;
}) {
  return (
    <article className="evidence-card">
      <div className="evidence-card-header">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-acid">
            Vật chứng {number}
          </div>
          <h2 className="mt-1 font-serif text-lg font-bold uppercase tracking-wide text-white">
            {title}
          </h2>
        </div>
        <span className="hidden font-mono text-[9px] uppercase tracking-widest text-[#71808a] sm:inline">
          {source}
        </span>
      </div>
      <div className="p-5 md:p-6">{children}</div>
    </article>
  );
}
