"use client";

import type { CaseData, Clue } from "@/data/case";
import EvidenceArtifacts from "./EvidenceArtifacts";

export default function SecretDocuments({
  caseData,
  slug,
  pinnedIds,
  pinnedCount,
  interrogationHits,
  onPin,
}: {
  caseData: CaseData;
  slug: string;
  pinnedIds: string[];
  pinnedCount: number;
  interrogationHits: number;
  onPin: (clue: Clue) => void;
}) {
  return (
    <section className="secret-documents dossier-page">
      <div className="dossier-page-heading">
        <span>Tài liệu bí mật / Tệp 04</span>
        <h2>Vật chứng đặt trên bàn</h2>
      </div>
      <EvidenceArtifacts
        caseData={caseData}
        slug={slug}
        pinnedIds={pinnedIds}
        pinnedCount={pinnedCount}
        interrogationHits={interrogationHits}
        onPin={onPin}
      />
    </section>
  );
}
