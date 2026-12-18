"use client";

import { useState } from "react";
import type { CaseData, Clue } from "@/data/case";

export default function PolaroidEvidence({
  polaroid,
  pinned,
  onPin,
}: {
  polaroid: CaseData["polaroid"];
  pinned: boolean;
  onPin: (clue: Clue) => void;
}) {
  const [showExif, setShowExif] = useState(false);

  return (
    <>
      <div className={`polaroid ${showExif ? "is-flipped" : ""}`}>
        {!showExif ? (
          <>
            <div className="polaroid-photo">
              <div className="photo-grid" aria-hidden="true" />
              <div className="photo-watermark">
                <span>Ảnh mô phỏng</span>
                <strong>{polaroid.frontLabel}</strong>
              </div>
            </div>
            <div className="polaroid-caption">“{polaroid.claim}”</div>
          </>
        ) : (
          <div className="polaroid-exif">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#716b60]">
              Mặt sau / Metadata ảnh
            </div>
            <dl className="mt-5 divide-y divide-[#bbb3a5]">
              {polaroid.exif.map((item) => (
                <div key={item.label} className="py-3">
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[#716b60]">
                    {item.label}
                  </dt>
                  <dd className="mt-1 font-sans text-xs leading-5">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setShowExif((current) => !current)}
          className="forensic-button"
        >
          <span aria-hidden="true">↻</span>
          {showExif ? "Lật mặt trước" : "Lật mặt sau / Soi EXIF"}
        </button>
        <button
          type="button"
          onClick={() => onPin(polaroid.clue)}
          className={`forensic-button ${pinned ? "is-active" : ""}`}
        >
          <span aria-hidden="true">⌖</span>
          {pinned ? "Đã ghim manh mối" : "Ghim manh mối"}
        </button>
      </div>
    </>
  );
}
