"use client";

import { useEffect, useMemo, useState } from "react";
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
  slug,
  pinnedIds,
  pinnedCount,
  interrogationHits,
  previewMode = false,
  onPin,
}: {
  caseData: CaseData;
  slug: string;
  pinnedIds: string[];
  pinnedCount: number;
  interrogationHits: number;
  previewMode?: boolean;
  onPin: (clue: Clue) => void;
}) {
  const [passwordUnlocked, setPasswordUnlocked] = useState(false);
  const [redactedUnlocked, setRedactedUnlocked] = useState(false);
  const [twoStepPinPassed, setTwoStepPinPassed] = useState(false);
  const [twoStepConfirmed, setTwoStepConfirmed] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [redactionKeyword, setRedactionKeyword] = useState("");
  const [twoStepPinInput, setTwoStepPinInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [redactionError, setRedactionError] = useState("");
  const [twoStepError, setTwoStepError] = useState("");

  const pin = useMemo(() => {
    const codeMatch = caseData.code.match(/(\d{4})$/);
    if (codeMatch) return codeMatch[1];
    const dateMatch = caseData.summary.match(/(\d{1,2})\/(\d{4})/);
    if (dateMatch) {
      return `${dateMatch[1].padStart(2, "0")}${dateMatch[2].slice(-2)}`;
    }
    return "2022";
  }, [caseData.code, caseData.summary]);

  const cipherKeyword =
    caseData.cipherPuzzle?.answer.trim().toUpperCase() ?? "ADN";
  const milestoneUnlocked = pinnedCount >= 2 || interrogationHits >= 1;

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`casedesk-doc-locks-${slug}`);
      if (stored) {
        const parsed = JSON.parse(stored) as {
          passwordUnlocked?: boolean;
          redactedUnlocked?: boolean;
          twoStepPinPassed?: boolean;
          twoStepConfirmed?: boolean;
        };
        setPasswordUnlocked(Boolean(parsed.passwordUnlocked));
        setRedactedUnlocked(Boolean(parsed.redactedUnlocked));
        setTwoStepPinPassed(Boolean(parsed.twoStepPinPassed));
        setTwoStepConfirmed(Boolean(parsed.twoStepConfirmed));
      }
    } catch {
      // Giữ trạng thái mặc định nếu trình duyệt chặn storage.
    }
  }, [slug]);

  function persistLocks(
    next: Partial<{
      passwordUnlocked: boolean;
      redactedUnlocked: boolean;
      twoStepPinPassed: boolean;
      twoStepConfirmed: boolean;
    }>,
  ) {
    try {
      const stored = localStorage.getItem(`casedesk-doc-locks-${slug}`);
      const current = stored
        ? (JSON.parse(stored) as Record<string, boolean>)
        : {};
      localStorage.setItem(
        `casedesk-doc-locks-${slug}`,
        JSON.stringify({ ...current, ...next }),
      );
    } catch {
      // Trạng thái vẫn được giữ trong phiên hiện tại.
    }
  }

  function unlockPassword() {
    if (passwordInput.trim() === pin) {
      setPasswordUnlocked(true);
      setPasswordError("");
      persistLocks({ passwordUnlocked: true });
    } else {
      setPasswordError("Mã mở khóa chưa đúng.");
    }
  }

  function unlockRedacted() {
    if (redactionKeyword.trim().toUpperCase() === cipherKeyword) {
      setRedactedUnlocked(true);
      setRedactionError("");
      persistLocks({ redactedUnlocked: true });
    } else {
      setRedactionError("Từ khóa chưa khớp với mật thư 05.");
    }
  }

  function passTwoStepPin() {
    if (twoStepPinInput.trim() === pin) {
      setTwoStepPinPassed(true);
      setTwoStepError("");
      persistLocks({ twoStepPinPassed: true });
    } else {
      setTwoStepError("Mã PIN 4 số chưa đúng.");
    }
  }

  function confirmTwoStepAccess() {
    setTwoStepConfirmed(true);
    setTwoStepError("");
    persistLocks({ twoStepConfirmed: true });
  }

  const passwordGate = (
    <div className="document-lock-gate">
      <div className="document-lock-seal">MẬT</div>
      <span>Vật chứng 01 · Cổng mật khẩu</span>
      <strong>Nhập mã 4 số để khôi phục tin nhắn Zalo</strong>
      <p>
        Mã được lấy từ ngày xảy ra vụ án trong mục 01 hoặc 02.
      </p>
      <div>
        <input
          value={passwordInput}
          onChange={(event) => {
            setPasswordInput(event.target.value.replace(/\D/g, "").slice(0, 4));
            setPasswordError("");
          }}
          inputMode="numeric"
          maxLength={4}
          placeholder="____"
          aria-label="Mã mở khóa 4 số"
        />
        <button type="button" onClick={unlockPassword}>Mở khóa tệp</button>
      </div>
      {passwordError && <small>{passwordError}</small>}
    </div>
  );

  const milestoneGate = (
    <div className="document-lock-gate document-milestone-gate">
      <div className="document-lock-seal">CẦN ĐỐI CHIẾU</div>
      <span>Vật chứng 02 · Niêm phong tiến độ</span>
      <strong>Chưa đủ điều kiện mở tài liệu</strong>
      <p>
        Thu thập đủ 2 mảnh ghép ở mục 02 hoặc bẻ gãy 1 lời khai ở mục 03.
      </p>
      <div className="document-milestone-progress">
        <i style={{ width: `${Math.min(100, (pinnedCount / 2) * 100)}%` }} />
      </div>
      <small>
        Đã ghim {pinnedCount}/2 · Đã bóc trần {interrogationHits}/1
      </small>
    </div>
  );

  const redactionGate = (
    <div className="redaction-gate">
      <span>Soi / Giải mã dòng bị bôi đen</span>
      <p>
        Tìm từ khóa trong Mật thư 05, sau đó nhập để làm hiện nội dung quan trọng.
      </p>
      <div>
        <input
          value={redactionKeyword}
          onChange={(event) => {
            setRedactionKeyword(event.target.value);
            setRedactionError("");
          }}
          placeholder="Từ khóa mật thư..."
          aria-label="Từ khóa giải mã"
        />
        <button type="button" onClick={unlockRedacted}>Soi &amp; giải mã</button>
      </div>
      {redactionError && <small>{redactionError}</small>}
    </div>
  );

  const twoStepGate = (
    <div className="document-lock-gate document-two-step-gate">
      <div className="document-lock-seal">MẬT · 2 BƯỚC</div>
      <span>Vật chứng 04 · Đang niêm phong</span>
      <strong>Xác thực quyền truy cập hồ sơ tư pháp</strong>
      <p>
        Tìm mã PIN 4 số từ ghi chú hiện trường để giải niêm phong tệp này.
      </p>
      {!twoStepPinPassed ? (
        <div>
          <input
            value={twoStepPinInput}
            onChange={(event) => {
              setTwoStepPinInput(
                event.target.value.replace(/\D/g, "").slice(0, 4),
              );
              setTwoStepError("");
            }}
            inputMode="numeric"
            maxLength={4}
            placeholder="Mã PIN ____"
            aria-label="Mã PIN 4 số"
          />
          <button type="button" onClick={passTwoStepPin}>
            Bước 1 · Nhập PIN
          </button>
        </div>
      ) : (
        <div className="document-auth-confirm">
          <span>✓ Bước 1 hoàn tất</span>
          <button type="button" onClick={confirmTwoStepAccess}>
            Bước 2 · Xác thực quyền truy cập
          </button>
        </div>
      )}
      {twoStepError && <small>{twoStepError}</small>}
    </div>
  );

  return (
    <section className="evidence-stream" aria-label="Luồng vật chứng">
      <EvidenceCard number="01" title="Tin nhắn Zalo" source="Khôi phục từ điện thoại">
        {previewMode || passwordUnlocked ? (
          <PhoneChat chat={caseData.chat} pinnedIds={pinnedIds} onPin={onPin} />
        ) : (
          passwordGate
        )}
      </EvidenceCard>

      <EvidenceCard number="02" title="Ảnh Polaroid Bé Trai" source="Tệp ảnh / Metadata">
        {previewMode || milestoneUnlocked ? (
          <PolaroidEvidence
            polaroid={caseData.polaroid}
            pinned={pinnedIds.includes(caseData.polaroid.clue.id)}
            onPin={onPin}
          />
        ) : (
          milestoneGate
        )}
      </EvidenceCard>

      <EvidenceCard number="03" title="Sao kê chuyển khoản" source="Chứng từ ngân hàng">
        {!previewMode && !redactedUnlocked && redactionGate}
        <LedgerEvidence
          bank={caseData.bank}
          pinned={pinnedIds.includes(caseData.bank.clue.id)}
          redactedUnlocked={previewMode || redactedUnlocked}
          onPin={onPin}
        />
      </EvidenceCard>

      <EvidenceCard number="04" title="Hồ sơ nhân thân & Báo cáo ADN" source="Hồ sơ tư pháp">
        {!previewMode && !twoStepConfirmed ? (
          twoStepGate
        ) : (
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
        )}
        {(previewMode || twoStepConfirmed) && (
          <PinButton
            clue={caseData.document.clue}
            pinned={pinnedIds.includes(caseData.document.clue.id)}
            onPin={onPin}
          />
        )}
      </EvidenceCard>
    </section>
  );
}
