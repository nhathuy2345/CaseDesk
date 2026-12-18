"use client";

import type { CaseData, Clue } from "@/data/case";

export default function CrimeSceneView({
  caseData,
  onPin,
}: {
  caseData: CaseData;
  onPin: (clue: Clue) => void;
}) {
  const hotspots: { id: string; label: string; detail: string; clue: Clue; style: string }[] = [
    {
      id: "group",
      label: "Nhóm kín",
      detail: caseData.chat.title,
      clue: { id: "scene-group", label: "Nhóm kín", detail: caseData.chat.title },
      style: "hotspot-one",
    },
    {
      id: "photo",
      label: "Tệp ảnh",
      detail: caseData.polaroid.frontLabel,
      clue: caseData.polaroid.clue,
      style: "hotspot-two",
    },
    {
      id: "ledger",
      label: "Dòng tiền",
      detail: caseData.bank.clue.detail,
      clue: caseData.bank.clue,
      style: "hotspot-three",
    },
  ];

  return (
    <section className="crime-scene dossier-page">
      <div className="dossier-page-heading">
        <span>Hồ sơ hiện trường / Bản đồ điều tra</span>
        <h2>Điểm nóng cần khám phá</h2>
      </div>
      <div className="crime-map">
        <div className="room-plan">
          <span className="room-label room-a">KHU VỰC LIÊN LẠC</span>
          <span className="room-label room-b">KHU VỰC TÀI CHÍNH</span>
          <span className="room-label room-c">KHU VỰC HỒ SƠ</span>
        </div>
        {hotspots.map((hotspot) => (
          <button
            key={hotspot.id}
            type="button"
            className={`scene-hotspot ${hotspot.style}`}
            onClick={() => onPin(hotspot.clue)}
          >
            <i aria-hidden="true" />
            <strong>{hotspot.label}</strong>
            <small>{hotspot.detail}</small>
          </button>
        ))}
      </div>
      <p className="scene-instruction">
        Nhấn vào vòng tròn khả nghi để thu thập mảnh ghép. Mảnh ghép sẽ được ghim tự động lên bảng điều tra.
      </p>
    </section>
  );
}
