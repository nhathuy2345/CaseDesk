"use client";

import Link from "next/link";
import { useState } from "react";
import type { CaseData, Rank } from "@/data/case";

export default function CaseCover({
  caseData,
  rank,
  onOpen,
}: {
  caseData: CaseData;
  rank?: Rank;
  onOpen?: () => void;
}) {
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const solved = Boolean(rank);

  const openButton = (
    <button type="button" onClick={onOpen} className="case-cover-open">
      <span aria-hidden="true">⌑</span>
      Mở hồ sơ điều tra
      <span aria-hidden="true">→</span>
    </button>
  );

  return (
    <main className="case-cover-screen">
      <div className="desk-shadow" aria-hidden="true" />
      <section className="case-cover dossier-paper">
        <div className="wax-seal" aria-hidden="true">MẬT</div>
        <div className="case-cover-kicker">CaseDesk / Hồ sơ mật</div>
        <div className="case-cover-rule" />
        <div className="case-cover-code">Mã hồ sơ: {caseData.code}</div>
        <h1>{caseData.title}</h1>
        <div className="case-cover-status">
          <span>{solved ? "Hồ sơ đã đóng" : "Đang điều tra"}</span>
          {solved && <strong>Rank {rank}</strong>}
        </div>
        <div className="case-cover-summary">
          <span>Tóm tắt từ Phòng Cảnh sát Hình sự</span>
          <p>{caseData.summary}</p>
        </div>
        <div className="case-cover-footer">
          <div>
            <span>Mức truy cập</span>
            <strong>Điều tra viên</strong>
          </div>
          <div>
            <span>Tiến độ tổng</span>
            <strong>{solved ? "3/3 Trọng điểm" : "0/3 Trọng điểm"}</strong>
          </div>
          {onOpen ? (
            openButton
          ) : (
            <Link href={`/case/${encodeURIComponent(caseData.slug)}`} className="case-cover-open">
              <span aria-hidden="true">⌑</span>
              Mở hồ sơ điều tra
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </section>

      <section className="coop-cover-card">
        <div>
          <span>Chơi cùng bạn bè</span>
          <h2>Phòng điều tra hợp tác</h2>
        </div>
        <button
          type="button"
          onClick={() => setRoomCode(`CD-${caseData.code.replace(/[^A-Z0-9]/gi, "").slice(-6)}`)}
        >
          Tạo phòng
        </button>
        <label>
          <span>Mã phòng</span>
          <input
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value)}
            placeholder="CD-XXXXXX"
          />
        </label>
        <button type="button" onClick={() => setRoomCode(joinCode.trim().toUpperCase())}>
          Nhập phòng
        </button>
        {roomCode && (
          <p className="coop-room-created">
            Mã phòng hiện tại: <strong>{roomCode}</strong>
          </p>
        )}
      </section>
    </main>
  );
}
