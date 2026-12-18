"use client";

import type { CaseData, Clue } from "@/data/case";
import EvidenceCard from "./EvidenceCard";
import PhoneChat from "./PhoneChat";
import PolaroidEvidence from "./PolaroidEvidence";
import LedgerEvidence from "./LedgerEvidence";

function PinButton({
  clue,
  pinned,
  onPin,
}: {
  clue: Clue;
  pinned: boolean;
  onPin: (clue: Clue) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onPin(clue)}
      className={`forensic-button mt-5 ${pinned ? "is-active" : ""}`}
    >
      <span aria-hidden="true">⌖</span>
      {pinned ? "Đã ghim manh mối" : "Ghim manh mối"}
    </button>
  );
}

export default function EvidenceArtifacts({
  caseData,
  pinnedIds,
  onPin,
}: {
  caseData: CaseData;
  pinnedIds: string[];
  onPin: (clue: Clue) => void;
}) {
  return (
    <section className="evidence-stream" aria-label="Luồng vật chứng">
      <EvidenceCard number="01" title="Tin nhắn Zalo" source="Khôi phục từ điện thoại">
        <PhoneChat chat={caseData.chat} pinnedIds={pinnedIds} onPin={onPin} />
      </EvidenceCard>

      <EvidenceCard number="02" title="Ảnh Polaroid Bé Trai" source="Tệp ảnh / Metadata">
        <PolaroidEvidence
          polaroid={caseData.polaroid}
          pinned={pinnedIds.includes(caseData.polaroid.clue.id)}
          onPin={onPin}
        />
      </EvidenceCard>

      <EvidenceCard number="03" title="Sao kê chuyển khoản" source="Chứng từ ngân hàng">
        <LedgerEvidence
          bank={caseData.bank}
          pinned={pinnedIds.includes(caseData.bank.clue.id)}
          onPin={onPin}
        />
      </EvidenceCard>

      <EvidenceCard number="04" title="Hồ sơ nhân thân & Báo cáo ADN" source="Hồ sơ tư pháp">
        <div className="forensic-document">
          <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#716b60]">
            Hồ sơ tư pháp / Bản sao
          </div>
          <dl className="mt-5 space-y-5">
            <div>
              <dt className="document-label">Tiền án nghi phạm</dt>
              <dd className="document-value">{caseData.document.criminalRecord}</dd>
            </div>
            <div>
              <dt className="document-label">Nguyên nhân phát sinh ý định</dt>
              <dd className="document-value">{caseData.document.motive}</dd>
            </div>
            <div className="border-l-4 border-[#a51919] pl-4">
              <dt className="document-label">Kết quả giám định ADN</dt>
              <dd className="document-value font-semibold">{caseData.document.dnaResult}</dd>
            </div>
            <div>
              <dt className="document-label">Kết luận sơ bộ</dt>
              <dd className="document-value">{caseData.document.preliminaryConclusion}</dd>
            </div>
          </dl>
        </div>
        <PinButton
          clue={caseData.document.clue}
          pinned={pinnedIds.includes(caseData.document.clue.id)}
          onPin={onPin}
        />
      </EvidenceCard>
    </section>
  );
}
