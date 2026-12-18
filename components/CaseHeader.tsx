"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CaseData, Rank } from "@/data/case";
import {
  isSoundEnabled,
  playPinClick,
  setSoundEnabled,
} from "@/lib/detective-audio";
import CoopPresence, { type CoopRole } from "./CoopPresence";

export default function CaseHeader({
  caseData,
  solved,
  rank,
  roomCode,
  coopRole,
  onlineCount,
  onCoopRoleChange,
}: {
  caseData: CaseData;
  solved: boolean;
  rank: Rank;
  roomCode: string;
  coopRole: CoopRole;
  onlineCount?: number;
  onCoopRoleChange: (nextRole: CoopRole) => void;
}) {
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playPinClick();
  }

  return (
    <header className="detective-header">
      <div className="detective-header-left">
        <Link href="/" className="detective-back">← Bìa hồ sơ</Link>
        <div>
          <span>{caseData.code} / Bàn điều tra</span>
          <h1>{caseData.title}</h1>
        </div>
      </div>
      <div className="detective-header-status">
        <button
          type="button"
          onClick={toggleSound}
          title="Bật/Tắt âm thanh bàn điều tra"
          className="rounded border border-[#72573a] bg-[#1e140d] px-2.5 py-1 font-mono text-[10px] text-[#ddb75f] hover:border-[#c9a24b]"
        >
          {soundOn ? "🔊 Âm thanh: BẬT" : "🔇 Âm thanh: TẮT"}
        </button>
        <span className={solved ? "is-resolved" : ""}>
          {solved ? `Đã đóng / Rank ${rank}` : "Đang điều tra"}
        </span>
        <CoopPresence
          roomCode={roomCode}
          slug={caseData.slug}
          role={coopRole}
          onlineCount={onlineCount}
          onRoleChange={onCoopRoleChange}
        />
      </div>
    </header>
  );
}
