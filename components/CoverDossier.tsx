"use client";

import Link from "next/link";
import type { CaseData, Rank } from "@/data/case";

export default function CoverDossier({
  caseData,
  rank,
}: {
  caseData: CaseData;
  rank?: Rank;
}) {
  const solved = Boolean(rank);

  return (
    <section className="case-paper relative overflow-hidden border border-[#9f9271] p-7 text-[#29261d] shadow-[0_35px_100px_rgba(0,0,0,.72)] md:p-12">
      <div className="paper-fold" aria-hidden="true" />
      <div
        className={`confidential-stamp ${solved ? "is-resolved" : ""}`}
        aria-label={solved ? "Hồ sơ đã đóng" : "Hồ sơ tuyệt mật"}
      >
        {solved ? "Case Closed" : "Confidential"}
      </div>

      <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#716b60]">
        CaseDesk / Hồ sơ mật
      </div>
      <div className="mt-16 border-b-2 border-[#29261d] pb-5">
        <div className="font-mono text-xs uppercase tracking-widest text-[#716b60]">
          Mã hồ sơ: {caseData.code}
        </div>
        <h1 className="mt-3 font-serif text-3xl font-black uppercase tracking-tight md:text-5xl">
          {caseData.title}
        </h1>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <span className="status-chip-paper">
          Trạng thái: {solved ? "Case Closed" : "Đang điều tra"}
        </span>
        {solved && (
          <span className="font-mono text-sm font-bold uppercase tracking-widest text-[#5b7c47]">
            Rank {rank}
          </span>
        )}
      </div>

      <div className="mt-8">
        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#716b60]">
          Tóm tắt từ Phòng Cảnh sát Hình sự
        </div>
        <p className="mt-4 max-w-[640px] font-sans text-sm leading-7 md:text-base">
          {caseData.summary}
        </p>
      </div>

      <div className="mt-10 grid gap-4 border-t border-[#9f9271] pt-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="font-mono text-[10px] uppercase leading-5 tracking-widest text-[#716b60]">
          Mức truy cập: Điều tra viên
          <br />
          Tiến độ được lưu trên trình duyệt
        </div>
        <Link
          href={`/case/${encodeURIComponent(caseData.slug)}`}
          className="case-open-button"
        >
          <span aria-hidden="true">⌑</span>
          Mở hồ sơ điều tra
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
