"use client";

import type { CaseData, Clue } from "@/data/case";

export default function PhoneChat({
  chat,
  onPin,
  pinnedIds,
}: {
  chat: CaseData["chat"];
  onPin: (clue: Clue) => void;
  pinnedIds: string[];
}) {
  return (
    <div className="phone-shell">
      <div className="phone-notch" aria-hidden="true" />
      <div className="phone-status">
        <span>09:41</span>
        <span>● ● ▰</span>
      </div>
      <div className="phone-contact">
        <div className="contact-avatar">Z</div>
        <div>
          <div className="font-sans text-sm font-semibold text-white">
            {chat.title}
          </div>
          <div className="font-mono text-[9px] uppercase tracking-widest text-[#89a06c]">
            Trực tuyến / đã sao lưu
          </div>
        </div>
      </div>
      <div className="phone-conversation">
        {chat.entries.map((entry, index) => {
          const clue: Clue = {
            id: `zalo-${index}`,
            label: `Tin nhắn ${String(index + 1).padStart(2, "0")}`,
            detail: entry.text,
          };
          const pinned = pinnedIds.includes(clue.id);
          return (
            <button
              key={`${entry.time}-${index}`}
              type="button"
              onClick={() => onPin(clue)}
              className={`chat-bubble ${entry.side === "them" ? "from-them" : "from-us"} ${pinned ? "is-pinned" : ""}`}
              title={pinned ? "Bỏ ghim trích dẫn" : "Ghim trích dẫn này"}
            >
              <span className="chat-meta">
                <span>{entry.side === "them" ? "Đối tượng" : "Bà Lan"}</span>
                <span>{entry.time}</span>
              </span>
              <span className="chat-text">{entry.text}</span>
              <span className="chat-pin-hint">{pinned ? "ĐÃ GHIM" : "＋ GHIM"}</span>
            </button>
          );
        })}
        <div className="blocked-message">
          <span aria-hidden="true">●</span>
          NGƯỜI DÙNG ĐÃ CHẶN
        </div>
      </div>
    </div>
  );
}
