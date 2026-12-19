import type { CaseData, Clue } from "@/data/case";

export type PuzzlePiece = {
  id: string;
  label: string;
  detail: string;
  source: string;
  kind: "chat" | "photo" | "ledger" | "document";
};

export type SuspectProfile = {
  id: string;
  name: string;
  role: string;
  status: "Đang nghi vấn" | "Cần đối chiếu" | "Đã loại trừ";
  testimony: string;
};

export function adaptCaseToPuzzlePieces(caseData: CaseData): PuzzlePiece[] {
  const chatPieces = caseData.chat.entries.map((entry, index) => ({
    id: `zalo-${index}`,
    label: `Lời khai Zalo ${String(index + 1).padStart(2, "0")}`,
    detail: entry.text,
    source: `${entry.time} · ${entry.side === "them" ? "Đối tượng" : "Bà Lan"}`,
    kind: "chat" as const,
  }));

  const extra: PuzzlePiece[] = [
    {
      id: caseData.polaroid.clue.id,
      label: caseData.polaroid.clue.label,
      detail: caseData.polaroid.clue.detail,
      source: "Ảnh Polaroid / EXIF",
      kind: "photo",
    },
    {
      id: caseData.bank.clue.id,
      label: caseData.bank.clue.label,
      detail: caseData.bank.clue.detail,
      source: "Sao kê / Ghi chú nội bộ",
      kind: "ledger",
    },
    {
      id: caseData.document.clue.id,
      label: caseData.document.clue.label,
      detail: caseData.document.clue.detail,
      source: "Hồ sơ tư pháp / ADN",
      kind: "document",
    },
  ];

  const raw = [...chatPieces, ...extra];
  const seen = new Map<string, number>();
  return raw.map((piece) => {
    const count = seen.get(piece.id) ?? 0;
    seen.set(piece.id, count + 1);
    return count === 0 ? piece : { ...piece, id: `${piece.id}-${count + 1}` };
  });
}

export function adaptCaseToSuspects(caseData: CaseData): SuspectProfile[] {
  if (caseData.suspects && caseData.suspects.length > 0) {
    return caseData.suspects.map((suspect) => ({
      id: suspect.id,
      name: suspect.name,
      role: suspect.role,
      status: suspect.status,
      testimony: suspect.testimony.map((entry) => entry.text).join(" "),
    }));
  }
  return [
    {
      id: "moi-gioi",
      name: "Môi giới / Đối tượng",
      role: "Người cam kết trọn gói và nhận chuyển khoản",
      status: "Đang nghi vấn",
      testimony: caseData.chat.entries
        .filter((entry) => entry.side === "them")
        .map((entry) => entry.text)
        .join(" "),
    },
    {
      id: "ba-lan",
      name: "Bà Lan",
      role: "Nạn nhân / Người yêu cầu đối chiếu",
      status: "Cần đối chiếu",
      testimony: caseData.chat.entries
        .filter((entry) => entry.side === "us")
        .map((entry) => entry.text)
        .join(" "),
    },
  ];
}

export function clueFromPiece(piece: PuzzlePiece): Clue {
  return { id: piece.id, label: piece.label, detail: piece.detail };
}
