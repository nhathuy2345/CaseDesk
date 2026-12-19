"use client";

import type { CaseData, Clue } from "@/data/case";

export default function LedgerEvidence({
  bank,
  pinned,
  redactedUnlocked = false,
  onPin,
}: {
  bank: CaseData["bank"];
  pinned: boolean;
  redactedUnlocked?: boolean;
  onPin: (clue: Clue) => void;
}) {
  const total = bank.transfers.reduce((sum, item) => sum + item.amount, 0);

  return (
    <>
      <div className="ledger">
        <div className="ledger-header">
          <span>Giai đoạn</span>
          <span>Số tiền</span>
        </div>
        {bank.transfers.map((transfer) => (
          <div key={transfer.stage} className="ledger-row">
            <span className={transfer.hidden && !redactedUnlocked ? "forensic-blur" : ""}>
              {transfer.stage}
            </span>
            <span className="ledger-amount">
              {transfer.amount.toLocaleString("vi-VN")} VNĐ
            </span>
          </div>
        ))}
        <div className="ledger-total">
          <span>Tổng cộng</span>
          <strong>{total.toLocaleString("vi-VN")} VNĐ</strong>
        </div>
      </div>

      <div className="internal-note">
        <div className="paperclip" aria-hidden="true" />
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#716b60]">
          Ghi chú nội bộ / Mở
        </div>
        <p className={`mt-4 font-sans text-sm leading-7 ${bank.internalNoteHidden && !redactedUnlocked ? "forensic-blur" : ""}`}>
          {bank.internalNote}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onPin(bank.clue)}
        className={`forensic-button mt-5 ${pinned ? "is-active" : ""}`}
      >
        <span aria-hidden="true">⌖</span>
        {pinned ? "Đã ghim manh mối" : "Ghim manh mối"}
      </button>
    </>
  );
}
