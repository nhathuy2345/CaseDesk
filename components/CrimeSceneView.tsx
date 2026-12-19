"use client";

import { useEffect, useMemo, useState } from "react";
import type { CaseData, Clue } from "@/data/case";

export default function CrimeSceneView({
  caseData,
  onPin,
  pinnedIds = [],
}: {
  caseData: CaseData;
  onPin: (clue: Clue) => void;
  pinnedIds?: string[];
}) {
  const [inspectedIds, setInspectedIds] = useState<string[]>([]);
  const [activeEvidence, setActiveEvidence] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(
        `casedesk-scene-${caseData.slug}`,
      );
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        setInspectedIds(
          parsed.filter((id): id is string => typeof id === "string"),
        );
      }
    } catch {
      setInspectedIds([]);
    }
  }, [caseData.slug]);

  const fallbackHotspots: {
    id: string;
    code: string;
    label: string;
    detail: string;
    observation: string;
    clue: Clue;
    x: number;
    y: number;
  }[] = [
    {
      id: "group",
      code: "EV-01",
      label: "Nhóm kín",
      detail: caseData.chat.title,
      observation:
        "Đối chiếu thời gian gửi tin nhắn, lời cam kết và yêu cầu gặp trực tiếp.",
      clue: { id: "scene-group", label: "Nhóm kín", detail: caseData.chat.title },
      x: 23,
      y: 27,
    },
    {
      id: "photo",
      code: "EV-02",
      label: "Tệp ảnh",
      detail: caseData.polaroid.frontLabel,
      observation:
        "Soi ngày chụp, ngày tải về, thiết bị và dấu vết dữ liệu camera gốc.",
      clue: caseData.polaroid.clue,
      x: 73,
      y: 30,
    },
    {
      id: "ledger",
      code: "EV-03",
      label: "Dòng tiền",
      detail: caseData.bank.clue.detail,
      observation:
        "Cộng từng đợt chuyển khoản và tìm mốc ghi chú nội bộ bất thường.",
      clue: caseData.bank.clue,
      x: 49,
      y: 73,
    },
  ];
  const hotspots =
    caseData.crimeScene?.hotspots.map((hotspot, index) => ({
      id: hotspot.id,
      code: `EV-${String(index + 1).padStart(2, "0")}`,
      label: hotspot.label,
      detail: hotspot.description,
      observation: hotspot.description,
      clue: hotspot.clue,
      x: hotspot.x,
      y: hotspot.y,
    })) ?? fallbackHotspots;

  const active = hotspots.find((item) => item.id === activeEvidence);
  const inspectedCount = inspectedIds.length;

  const threadLines = useMemo(() => {
    if (inspectedCount < 2) return [];
    const inspected = hotspots.filter((item) => inspectedIds.includes(item.id));
    return inspected.flatMap((from, index) =>
      inspected.slice(index + 1).map((to) => ({
        from,
        to,
        key: `${from.id}-${to.id}`,
      })),
    );
  }, [hotspots, inspectedCount, inspectedIds]);

  function inspect(id: string) {
    setActiveEvidence(id);
    setInspectedIds((current) => {
      const next = current.includes(id) ? current : [...current, id];
      try {
        localStorage.setItem(
          `casedesk-scene-${caseData.slug}`,
          JSON.stringify(next),
        );
      } catch {
        // Trạng thái vẫn được giữ trong phiên hiện tại.
      }
      return next;
    });
  }

  function closeModal() {
    setActiveEvidence(null);
  }

  function pinActive() {
    if (!active) return;
    onPin(active.clue);
  }

  return (
    <section className="crime-scene dossier-page">
      <div className="dossier-page-heading">
        <span>Hồ sơ hiện trường / Bản đồ điều tra</span>
        <h2>Điểm nóng cần khám phá</h2>
      </div>
      <div className="crime-map">
        <svg
          className="scene-blueprint"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M8 10 H92 V88 H8 Z" />
          <path d="M8 48 H58 V88" />
          <path d="M58 10 V48 H92" />
          <path d="M58 48 H92" />
          <path d="M25 10 V25 M25 40 V48" />
          <path d="M78 48 V63 M78 78 V88" />
          <rect x="14" y="17" width="21" height="17" />
          <rect x="66" y="18" width="19" height="14" />
          <rect x="20" y="59" width="24" height="18" />
        </svg>
        <span className="scene-coordinate coord-a1">A1</span>
        <span className="scene-coordinate coord-b2">B2</span>
        <span className="scene-coordinate coord-c3">C3</span>
        <span className="scene-room room-a">KHU LIÊN LẠC</span>
        <span className="scene-room room-b">KHU TÀI CHÍNH</span>
        <span className="scene-room room-c">KHU HỒ SƠ</span>
        <svg
          className="scene-thread"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {threadLines.map(({ from, to, key }) => (
            <line
              key={key}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
            />
          ))}
        </svg>
        {hotspots.map((hotspot) => (
          (() => {
            const collected = pinnedIds.includes(hotspot.clue.id);
            const inspected = inspectedIds.includes(hotspot.id);
            return (
              <button
                key={hotspot.id}
                type="button"
                className={`scene-hotspot ${collected ? "is-collected" : ""} ${inspected ? "is-inspected" : ""}`}
                style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
                onClick={() => inspect(hotspot.id)}
              >
                <span className="scene-evidence-code">{hotspot.code}</span>
                <i aria-hidden="true">
                  {collected ? "✓" : inspected ? "◉" : "?"}
                </i>
                <strong>{hotspot.label}</strong>
                <small>{hotspot.detail}</small>
                <em>
                  {collected
                    ? "ĐÃ THU THẬP"
                    : inspected
                      ? "ĐÃ SOI"
                      : "CHƯA KIỂM TRA"}
                </em>
              </button>
            );
          })()
        ))}
      </div>
      <p className="scene-instruction">
        Nhấn vào vật chứng để soi chi tiết. Khi đã khám phá ít nhất 2 điểm,
        hệ thống sẽ nối các bằng chứng bằng dây điều tra.
      </p>

      {active && (
        <div className="scene-modal-backdrop" role="presentation" onMouseDown={closeModal}>
          <section
            className="scene-inspection-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="scene-inspection-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="inspection-drawer-top">
              <span id="scene-inspection-title">{active.code} / SOI CẬN CẢNH</span>
              <button type="button" onClick={closeModal} aria-label="Đóng cửa sổ soi chi tiết">
                ×
              </button>
            </div>
            <div className="inspection-evidence-object">
              <i aria-hidden="true">{pinnedIds.includes(active.clue.id) ? "✓" : "⌕"}</i>
              <div>
                <strong>{active.label}</strong>
                <p>{active.detail}</p>
              </div>
            </div>
            <div className="inspection-observation">
              <span>Ghi nhận điều tra</span>
              <p>{active.observation}</p>
            </div>
            <div className="inspection-actions">
              <button
                type="button"
                className={pinnedIds.includes(active.clue.id) ? "is-pinned" : ""}
                onClick={pinActive}
              >
                {pinnedIds.includes(active.clue.id)
                  ? "ĐÃ GHIM LÊN BẢNG"
                  : "GHIM LÊN BẢNG"}
              </button>
              <button type="button" onClick={closeModal}>Đóng hồ sơ</button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
