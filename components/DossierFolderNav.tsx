"use client";

import type { CoopRole } from "./CoopPresence";

export type DossierFolder =
  | "overview"
  | "scene"
  | "testimony"
  | "documents"
  | "cipher"
  | "board";

const folders: { id: DossierFolder; number: string; label: string }[] = [
  { id: "overview", number: "01", label: "Mở hồ sơ / Tổng quan" },
  { id: "scene", number: "02", label: "Khám phá hiện trường" },
  { id: "testimony", number: "03", label: "Lời khai nghi phạm" },
  { id: "documents", number: "04", label: "Tài liệu bí mật" },
  { id: "cipher", number: "05", label: "Mật thư" },
  { id: "board", number: "06", label: "Bảng điều tra" },
];

export function isFolderAllowedForRole(folder: DossierFolder, role: CoopRole): boolean {
  if (role === "ALL") return true;
  if (role === "FIELD") {
    return folder === "overview" || folder === "scene" || folder === "testimony" || folder === "board";
  }
  return folder === "overview" || folder === "documents" || folder === "cipher" || folder === "board";
}

export default function DossierFolderNav({
  active,
  coopRole = "ALL",
  onChange,
}: {
  active: DossierFolder;
  coopRole?: CoopRole;
  onChange: (folder: DossierFolder) => void;
}) {
  return (
    <nav className="dossier-folder-nav" aria-label="Thư mục hồ sơ">
      {folders.map((folder) => {
        const locked = !isFolderAllowedForRole(folder.id, coopRole);
        return (
          <button
            key={folder.id}
            type="button"
            onClick={() => onChange(folder.id)}
            className={`${active === folder.id ? "is-active" : ""} ${locked ? "opacity-55" : ""}`}
          >
            <span>{locked ? "🔒" : folder.number}</span>
            <strong>{folder.label}</strong>
          </button>
        );
      })}
    </nav>
  );
}
