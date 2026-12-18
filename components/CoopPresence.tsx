"use client";

import { useEffect, useState } from "react";

export type CoopRole = "ALL" | "FIELD" | "ARCHIVE";

export default function CoopPresence({
  roomCode,
  slug,
  role,
  onlineCount,
  onRoleChange,
}: {
  roomCode: string;
  slug: string;
  role: CoopRole;
  onlineCount?: number;
  onRoleChange: (nextRole: CoopRole) => void;
}) {
  const [localOnline, setLocalOnline] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel(`casedesk-room-${slug}`);
    channel.postMessage({ type: "join", slug, at: Date.now() });
    channel.onmessage = (event) => {
      if (event.data?.type === "join") setLocalOnline((current) => Math.min(4, current + 1));
    };
    return () => channel.close();
  }, [slug]);

  const displayedOnline = Math.max(localOnline, onlineCount ?? 1);

  async function copyInvite() {
    const suggestedPartnerRole =
      role === "FIELD" ? "&role=ARCHIVE" : role === "ARCHIVE" ? "&role=FIELD" : "";
    await navigator.clipboard?.writeText(
      `${window.location.origin}/case/${slug}?room=${roomCode}${suggestedPartnerRole}`,
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section className="coop-presence">
      <div className="coop-room">
        <span>Phòng hợp tác</span>
        <strong>{roomCode}</strong>
      </div>
      <select
        aria-label="Vai trò điều tra Co-op"
        value={role}
        onChange={(event) => onRoleChange(event.target.value as CoopRole)}
        className="rounded border border-[#72573a] bg-[#1e140d] px-2 py-1 font-mono text-[10px] text-[#eadcc2]"
      >
        <option value="ALL">Toàn quyền (Đơn)</option>
        <option value="FIELD">Vai A: Hiện trường &amp; Lời khai</option>
        <option value="ARCHIVE">Vai B: Tài liệu &amp; Mật thư</option>
      </select>
      <div
        className="coop-avatars"
        aria-label={`${displayedOnline} điều tra viên đang online`}
      >
        <i className="avatar-brass">A</i>
        <i className="avatar-green">B</i>
        <i className="avatar-red">C</i>
        <span>{displayedOnline} ONLINE</span>
      </div>
      <button type="button" onClick={copyInvite}>
        {copied ? "Đã sao chép" : "Mời bạn"}
      </button>
    </section>
  );
}
