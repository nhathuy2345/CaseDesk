"use client";

import type { AdminCase } from "@/lib/admin-case-schema";

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const cardClass =
  "rounded border border-[#72573a]/80 bg-[#1e140d] p-4 space-y-3 text-[#eadcc2]";
const inputClass =
  "w-full rounded border border-[#72573a] bg-[#2b1d14] px-3 py-2 font-sans text-sm text-[#eadcc2]";
const labelClass = "flex flex-col gap-1 font-sans text-xs text-[#bda98b]";
const addBtnClass =
  "rounded border border-[#c9a24b] bg-[#c9a24b]/15 px-3 py-1.5 font-sans text-xs font-semibold text-[#ddb75f] hover:bg-[#c9a24b]/25";
const removeBtnClass =
  "rounded border border-[#9e2a2b]/70 px-2.5 py-1 font-sans text-xs text-[#efaaa5] hover:bg-[#9e2a2b]/20";

export function CoverMetaEditor({
  value,
  onChange,
}: {
  value: AdminCase["coverMeta"];
  onChange: (next: AdminCase["coverMeta"]) => void;
}) {
  return (
    <div className="admin-span-two grid gap-3 sm:grid-cols-2">
      <label className={labelClass}>
        <span>Mức độ tiếp cận</span>
        <input
          className={inputClass}
          value={value.accessLevel}
          onChange={(e) => onChange({ ...value, accessLevel: e.target.value })}
        />
      </label>
      <label className={labelClass}>
        <span>Loại vụ án</span>
        <input
          className={inputClass}
          value={value.caseType}
          onChange={(e) => onChange({ ...value, caseType: e.target.value })}
        />
      </label>
      <label className={labelClass}>
        <span>Địa điểm</span>
        <input
          className={inputClass}
          value={value.location}
          onChange={(e) => onChange({ ...value, location: e.target.value })}
        />
      </label>
      <label className={labelClass}>
        <span>Ngày ghi nhận</span>
        <input
          className={inputClass}
          value={value.date}
          onChange={(e) => onChange({ ...value, date: e.target.value })}
        />
      </label>
    </div>
  );
}

export function FocalPointsEditor({
  items,
  onChange,
}: {
  items: AdminCase["focalPoints"];
  onChange: (next: AdminCase["focalPoints"]) => void;
}) {
  function addItem() {
    const nextOrder = items.length + 1;
    onChange([
      ...items,
      {
        id: uid("fp"),
        order: nextOrder,
        question: "Câu hỏi trọng điểm mới...",
        type: "text",
        acceptedAnswers: ["đáp án mẫu"],
        unlocksSectionId: "documents",
        hints: ["Gợi ý 1", "Gợi ý 2", "Gợi ý 3"],
        solutionExplanation: "Giải thích đáp án...",
        status: nextOrder === 1 ? "ACTIVE" : "LOCKED",
      },
    ]);
  }

  function updateItem(index: number, patch: Partial<AdminCase["focalPoints"][number]>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    const filtered = items
      .filter((_, i) => i !== index)
      .map((item, i) => ({ ...item, order: i + 1 }));
    onChange(filtered);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-[#c9a24b]">
          Danh sách Trọng điểm ({items.length})
        </span>
        <button type="button" onClick={addItem} className={addBtnClass}>
          + Thêm Trọng điểm
        </button>
      </div>

      {items.map((fp, index) => (
        <div key={fp.id} className={cardClass}>
          <div className="flex items-center justify-between border-b border-[#72573a]/50 pb-2">
            <strong className="font-serif text-sm text-[#ddb75f]">
              Trọng điểm #{fp.order} ({fp.id})
            </strong>
            <button
              type="button"
              onClick={() => removeItem(index)}
              disabled={items.length <= 1}
              className={removeBtnClass}
            >
              Xóa
            </button>
          </div>
          <label className={labelClass}>
            <span>Câu hỏi</span>
            <input
              className={inputClass}
              value={fp.question}
              onChange={(e) => updateItem(index, { question: e.target.value })}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              <span>Kiểu câu hỏi</span>
              <select
                className={inputClass}
                value={fp.type}
                onChange={(e) =>
                  updateItem(index, {
                    type: e.target.value as "text" | "choice",
                  })
                }
              >
                <option value="text">Nhập đáp án</option>
                <option value="choice">Chọn phương án</option>
              </select>
            </label>
            {fp.type === "choice" && (
              <label className={labelClass}>
                <span>Phương án (phân cách bằng dấu phẩy)</span>
                <input
                  className={inputClass}
                  value={(fp.choices ?? []).join(", ")}
                  onChange={(e) =>
                    updateItem(index, {
                      choices: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </label>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              <span>Đáp án chấp nhận (phân cách bằng dấu phẩy)</span>
              <input
                className={inputClass}
                value={fp.acceptedAnswers.join(", ")}
                onChange={(e) =>
                  updateItem(index, {
                    acceptedAnswers: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }

              />
            </label>
            <label className={labelClass}>
              <span>Mở khóa mục</span>
              <select
                className={inputClass}
                value={fp.unlocksSectionId}
                onChange={(e) =>
                  updateItem(index, {
                    unlocksSectionId: e.target.value as AdminCase["focalPoints"][number]["unlocksSectionId"],
                  })
                }
              >
                <option value="overview">overview</option>
                <option value="scene">scene</option>
                <option value="testimony">testimony</option>
                <option value="documents">documents</option>
                <option value="cipher">cipher</option>
                <option value="board">board</option>
              </select>
            </label>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {[0, 1, 2].map((hintIdx) => (
              <label key={hintIdx} className={labelClass}>
                <span>Gợi ý {hintIdx + 1}</span>
                <input
                  className={inputClass}
                  value={fp.hints[hintIdx]}
                  onChange={(e) => {
                    const nextHints = [...fp.hints] as [string, string, string];
                    nextHints[hintIdx] = e.target.value;
                    updateItem(index, { hints: nextHints });
                  }}
                />
              </label>
            ))}
          </div>
          <label className={labelClass}>
            <span>Giải thích lời giải</span>
            <textarea
              rows={2}
              className={inputClass}
              value={fp.solutionExplanation}
              onChange={(e) =>
                updateItem(index, { solutionExplanation: e.target.value })
              }
            />
          </label>
        </div>
      ))}
    </div>
  );
}

export function VerdictEditor({
  value,
  suspects,
  cluePieces,
  onChange,
}: {
  value: AdminCase["verdict"];
  suspects: AdminCase["suspects"];
  cluePieces: AdminCase["cluePieces"];
  onChange: (next: AdminCase["verdict"]) => void;
}) {
  return (
    <div className="space-y-4">
      <div className={cardClass}>
        <strong className="font-serif text-sm text-[#ddb75f]">
          Cấu hình kết luận 3 bước
        </strong>
        <label className={labelClass}>
          <span>Nghi phạm đúng</span>
          <select
            className={inputClass}
            value={value.suspectId}
            onChange={(e) =>
              onChange({ ...value, suspectId: e.target.value })
            }
          >
            {suspects.map((suspect) => (
              <option key={suspect.id} value={suspect.id}>
                {suspect.name} · {suspect.role}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          <span>Phương án hướng giải quyết (phân cách bằng dấu phẩy)</span>
          <input
            className={inputClass}
            value={value.resolutionChoices.join(", ")}
            onChange={(e) =>
              onChange({
                ...value,
                resolutionChoices: e.target.value
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean),
              })
            }
          />
        </label>
        <label className={labelClass}>
          <span>Hướng giải quyết đúng</span>
          <input
            className={inputClass}
            value={value.correctResolution}
            onChange={(e) =>
              onChange({ ...value, correctResolution: e.target.value })
            }
          />
        </label>
        <label className={labelClass}>
          <span>Bằng chứng then chốt đúng</span>
          <select
            className={inputClass}
            value={value.evidenceId}
            onChange={(e) =>
              onChange({ ...value, evidenceId: e.target.value })
            }
          >
            {cluePieces.map((piece) => (
              <option key={piece.id} value={piece.id}>
                {piece.label} · {piece.id}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

export function CrimeSceneEditor({
  value,
  cluePieces,
  onChange,
}: {
  value: AdminCase["crimeScene"];
  cluePieces: AdminCase["cluePieces"];
  onChange: (next: AdminCase["crimeScene"]) => void;
}) {
  function addHotspot() {
    onChange({
      ...value,
      hotspots: [
        ...value.hotspots,
        {
          id: uid("hs"),
          label: "Điểm nóng mới",
          description: "Mô tả dấu vết tại vị trí này...",
          x: 50,
          y: 50,
          cluePieceId: cluePieces[0]?.id ?? "clue-1",
        },
      ],
    });
  }

  return (
    <div className="space-y-4">
      <label className={labelClass}>
        <span>Bố cục hiện trường (layout)</span>
        <input
          className={inputClass}
          value={value.layout}
          onChange={(e) => onChange({ ...value, layout: e.target.value })}
        />
      </label>

      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-[#c9a24b]">
          Điểm nóng hiện trường ({value.hotspots.length})
        </span>
        <button type="button" onClick={addHotspot} className={addBtnClass}>
          + Thêm điểm nóng
        </button>
      </div>

      {value.hotspots.map((hs, index) => (
        <div key={hs.id} className={cardClass}>
          <div className="flex items-center justify-between border-b border-[#72573a]/50 pb-2">
            <strong className="font-serif text-sm text-[#ddb75f]">
              {hs.label} ({hs.id})
            </strong>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  hotspots: value.hotspots.filter((_, i) => i !== index),
                })
              }
              className={removeBtnClass}
            >
              Xóa
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              <span>Tên điểm nóng</span>
              <input
                className={inputClass}
                value={hs.label}
                onChange={(e) =>
                  onChange({
                    ...value,
                    hotspots: value.hotspots.map((item, i) =>
                      i === index ? { ...item, label: e.target.value } : item,
                    ),
                  })
                }
              />
            </label>
            <label className={labelClass}>
              <span>Mảnh ghép liên kết (cluePieceId)</span>
              <select
                className={inputClass}
                value={hs.cluePieceId}
                onChange={(e) =>
                  onChange({
                    ...value,
                    hotspots: value.hotspots.map((item, i) =>
                      i === index ? { ...item, cluePieceId: e.target.value } : item,
                    ),
                  })
                }
              >
                {cluePieces.map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    {cp.label} ({cp.id})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={labelClass}>
            <span>Mô tả</span>
            <textarea
              rows={2}
              className={inputClass}
              value={hs.description}
              onChange={(e) =>
                onChange({
                  ...value,
                  hotspots: value.hotspots.map((item, i) =>
                    i === index ? { ...item, description: e.target.value } : item,
                  ),
                })
              }
            />
          </label>
        </div>
      ))}
    </div>
  );
}

export function SuspectsEditor({
  items,
  onChange,
}: {
  items: AdminCase["suspects"];
  onChange: (next: AdminCase["suspects"]) => void;
}) {
  function addSuspect() {
    onChange([
      ...items,
      {
        id: uid("suspect"),
        name: "Nghi phạm mới",
        role: "Vai trò trong vụ án",
        status: "Đang nghi vấn",
        testimony: [
          {
            id: uid("testimony"),
            time: "09:00",
            text: "Nội dung lời khai ban đầu...",
          },
        ],
      },
    ]);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-[#c9a24b]">
          Danh sách nghi phạm ({items.length})
        </span>
        <button type="button" onClick={addSuspect} className={addBtnClass}>
          + Thêm nghi phạm
        </button>
      </div>

      {items.map((suspect, sIdx) => (
        <div key={suspect.id} className={cardClass}>
          <div className="flex items-center justify-between border-b border-[#72573a]/50 pb-2">
            <strong className="font-serif text-sm text-[#ddb75f]">
              {suspect.name}
            </strong>
            <button
              type="button"
              onClick={() =>
                items.length > 1 && onChange(items.filter((_, i) => i !== sIdx))
              }
              disabled={items.length <= 1}
              className={removeBtnClass}
            >
              Xóa
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={labelClass}>
              <span>Họ tên</span>
              <input
                className={inputClass}
                value={suspect.name}
                onChange={(e) =>
                  onChange(
                    items.map((item, i) =>
                      i === sIdx ? { ...item, name: e.target.value } : item,
                    ),
                  )
                }
              />
            </label>
            <label className={labelClass}>
              <span>Vai trò</span>
              <input
                className={inputClass}
                value={suspect.role}
                onChange={(e) =>
                  onChange(
                    items.map((item, i) =>
                      i === sIdx ? { ...item, role: e.target.value } : item,
                    ),
                  )
                }
              />
            </label>
            <label className={labelClass}>
              <span>Trạng thái</span>
              <select
                className={inputClass}
                value={suspect.status}
                onChange={(e) =>
                  onChange(
                    items.map((item, i) =>
                      i === sIdx
                        ? {
                            ...item,
                            status: e.target.value as AdminCase["suspects"][number]["status"],
                          }
                        : item,
                    ),
                  )
                }
              >
                <option value="Đang nghi vấn">Đang nghi vấn</option>
                <option value="Cần đối chiếu">Cần đối chiếu</option>
                <option value="Đã loại trừ">Đã loại trừ</option>
              </select>
            </label>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#bda98b]">
                Lời khai ({suspect.testimony.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange(
                    items.map((item, i) =>
                      i === sIdx
                        ? {
                            ...item,
                            testimony: [
                              ...item.testimony,
                              { id: uid("testimony"), time: "10:00", text: "Lời khai mới..." },
                            ],
                          }
                        : item,
                    ),
                  )
                }
                className={addBtnClass}
              >
                + Thêm lời khai
              </button>
            </div>
            {suspect.testimony.map((t, tIdx) => (
              <div
                key={t.id}
                className="space-y-2 rounded border border-[#72573a]/50 bg-[#2b1d14] p-2.5"
              >
                <div className="grid gap-2 sm:grid-cols-[100px_1fr_auto]">
                  <input
                    className={inputClass}
                    value={t.time}
                    onChange={(e) =>
                      onChange(
                        items.map((item, i) =>
                          i === sIdx
                            ? {
                                ...item,
                                testimony: item.testimony.map((row, j) =>
                                  j === tIdx ? { ...row, time: e.target.value } : row,
                                ),
                              }
                            : item,
                        ),
                      )
                    }
                  />
                  <input
                    className={inputClass}
                    value={t.text}
                    onChange={(e) =>
                      onChange(
                        items.map((item, i) =>
                          i === sIdx
                            ? {
                                ...item,
                                testimony: item.testimony.map((row, j) =>
                                  j === tIdx ? { ...row, text: e.target.value } : row,
                                ),
                              }
                            : item,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        items.map((item, i) =>
                          i === sIdx
                            ? {
                                ...item,
                                testimony: item.testimony.filter((_, j) => j !== tIdx),
                              }
                            : item,
                        ),
                      )
                    }
                    className={removeBtnClass}
                  >
                    Xóa
                  </button>
                </div>
                <input
                  className={inputClass}
                  placeholder="Phản ứng lật mặt khi bị chất vấn đúng vật chứng (tùy chọn)..."
                  value={t.contradiction ?? ""}
                  onChange={(e) =>
                    onChange(
                      items.map((item, i) =>
                        i === sIdx
                          ? {
                              ...item,
                              testimony: item.testimony.map((row, j) =>
                                j === tIdx
                                  ? { ...row, contradiction: e.target.value || undefined }
                                  : row,
                              ),
                            }
                          : item,
                      ),
                    )
                  }
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DocumentsEditor({
  value,
  onChange,
}: {
  value: AdminCase["secretDocuments"];
  onChange: (next: AdminCase["secretDocuments"]) => void;
}) {
  return (
    <div className="space-y-5">
      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <strong className="font-serif text-sm text-[#ddb75f]">
            Tin nhắn thu giữ ({value.messages.length})
          </strong>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                messages: [
                  ...value.messages,
                  {
                    id: uid("msg"),
                    sender: "Đối tượng",
                    time: "12:00",
                    content: "Nội dung tin nhắn...",
                  },
                ],
              })
            }
            className={addBtnClass}
          >
            + Thêm tin nhắn
          </button>
        </div>
        {value.messages.map((msg, idx) => (
          <div
            key={msg.id}
            className="grid gap-2 rounded border border-[#72573a]/50 bg-[#2b1d14] p-2.5 sm:grid-cols-[120px_90px_1fr_auto]"
          >
            <input
              className={inputClass}
              value={msg.sender}
              onChange={(e) =>
                onChange({
                  ...value,
                  messages: value.messages.map((m, i) =>
                    i === idx ? { ...m, sender: e.target.value } : m,
                  ),
                })
              }
            />
            <input
              className={inputClass}
              value={msg.time}
              onChange={(e) =>
                onChange({
                  ...value,
                  messages: value.messages.map((m, i) =>
                    i === idx ? { ...m, time: e.target.value } : m,
                  ),
                })
              }
            />
            <input
              className={inputClass}
              value={msg.content}
              onChange={(e) =>
                onChange({
                  ...value,
                  messages: value.messages.map((m, i) =>
                    i === idx ? { ...m, content: e.target.value } : m,
                  ),
                })
              }
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  messages: value.messages.filter((_, i) => i !== idx),
                })
              }
              className={removeBtnClass}
            >
              Xóa
            </button>
          </div>
        ))}
      </div>

      <div className={cardClass}>
        <strong className="font-serif text-sm text-[#ddb75f]">
          Ảnh Polaroid &amp; EXIF
        </strong>
        <label className={labelClass}>
          <span>Chú thích mặt trước</span>
          <input
            className={inputClass}
            value={value.polaroid.caption}
            onChange={(e) =>
              onChange({
                ...value,
                polaroid: { ...value.polaroid, caption: e.target.value },
              })
            }
          />
        </label>
        <div className="flex items-center justify-between pt-1">
          <span className="font-mono text-[11px] text-[#bda98b]">
            Thông số EXIF ({value.polaroid.exifData.length})
          </span>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                polaroid: {
                  ...value.polaroid,
                  exifData: [
                    ...value.polaroid.exifData,
                    { label: "Thiết bị", value: "Camera" },
                  ],
                },
              })
            }
            className={addBtnClass}
          >
            + Thêm EXIF
          </button>
        </div>
        {value.polaroid.exifData.map((row, idx) => (
          <div key={`${row.label}-${idx}`} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input
              className={inputClass}
              value={row.label}
              onChange={(e) =>
                onChange({
                  ...value,
                  polaroid: {
                    ...value.polaroid,
                    exifData: value.polaroid.exifData.map((r, i) =>
                      i === idx ? { ...r, label: e.target.value } : r,
                    ),
                  },
                })
              }
            />
            <input
              className={inputClass}
              value={row.value}
              onChange={(e) =>
                onChange({
                  ...value,
                  polaroid: {
                    ...value.polaroid,
                    exifData: value.polaroid.exifData.map((r, i) =>
                      i === idx ? { ...r, value: e.target.value } : r,
                    ),
                  },
                })
              }
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  polaroid: {
                    ...value.polaroid,
                    exifData: value.polaroid.exifData.filter((_, i) => i !== idx),
                  },
                })
              }
              className={removeBtnClass}
            >
              Xóa
            </button>
          </div>
        ))}
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between">
          <strong className="font-serif text-sm text-[#ddb75f]">
            Sao kê giao dịch ({value.ledger.rows.length})
          </strong>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                ledger: {
                  ...value.ledger,
                  rows: [...value.ledger.rows, { stage: "Đợt mới", amount: 0 }],
                },
              })
            }
            className={addBtnClass}
          >
            + Thêm giao dịch
          </button>
        </div>
        {value.ledger.rows.map((row, idx) => (
          <div key={`${row.stage}-${idx}`} className="grid gap-2 sm:grid-cols-[1fr_160px_auto]">
            <input
              className={inputClass}
              value={row.stage}
              onChange={(e) =>
                onChange({
                  ...value,
                  ledger: {
                    ...value.ledger,
                    rows: value.ledger.rows.map((r, i) =>
                      i === idx ? { ...r, stage: e.target.value } : r,
                    ),
                  },
                })
              }
            />
            <input
              type="number"
              className={inputClass}
              value={row.amount}
              onChange={(e) =>
                onChange({
                  ...value,
                  ledger: {
                    ...value.ledger,
                    rows: value.ledger.rows.map((r, i) =>
                      i === idx ? { ...r, amount: Number(e.target.value) } : r,
                    ),
                  },
                })
              }
            />
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  ledger: {
                    ...value.ledger,
                    rows: value.ledger.rows.filter((_, i) => i !== idx),
                  },
                })
              }
              className={removeBtnClass}
            >
              Xóa
            </button>
          </div>
        ))}
        <label className={labelClass}>
          <span>Ghi chú nội bộ</span>
          <textarea
            rows={2}
            className={inputClass}
            value={value.ledger.internalNote}
            onChange={(e) =>
              onChange({
                ...value,
                ledger: { ...value.ledger, internalNote: e.target.value },
              })
            }
          />
        </label>
      </div>
    </div>
  );
}

export function CipherEditor({
  value,
  cluePieces,
  onChange,
}: {
  value: AdminCase["cipherPuzzle"];
  cluePieces: AdminCase["cluePieces"];
  onChange: (next: AdminCase["cipherPuzzle"]) => void;
}) {
  return (
    <div className={cardClass}>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={labelClass}>
          <span>Loại mật thư</span>
          <select
            className={inputClass}
            value={value.type}
            onChange={(e) =>
              onChange({
                ...value,
                type: e.target.value as AdminCase["cipherPuzzle"]["type"],
              })
            }
          >
            <option value="CAESAR">CAESAR</option>
            <option value="NUMBER_LOCK">NUMBER_LOCK</option>
            <option value="IMAGE_PIECES">IMAGE_PIECES</option>
          </select>
        </label>
        <label className={labelClass}>
          <span>Đáp án giải mã</span>
          <input
            className={inputClass}
            value={value.answer}
            onChange={(e) => onChange({ ...value, answer: e.target.value })}
          />
        </label>
        <label className={labelClass}>
          <span>Mảnh ghép thưởng</span>
          <select
            className={inputClass}
            value={value.rewardCluePieceId}
            onChange={(e) =>
              onChange({ ...value, rewardCluePieceId: e.target.value })
            }
          >
            {cluePieces.map((cp) => (
              <option key={cp.id} value={cp.id}>
                {cp.label} ({cp.id})
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={labelClass}>
        <span>Dữ liệu đề bài mật thư</span>
        <textarea
          rows={3}
          className={inputClass}
          value={value.puzzleData}
          onChange={(e) => onChange({ ...value, puzzleData: e.target.value })}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <label key={idx} className={labelClass}>
            <span>Gợi ý {idx + 1}</span>
            <input
              className={inputClass}
              value={value.hints[idx]}
              onChange={(e) => {
                const next = [...value.hints] as [string, string, string];
                next[idx] = e.target.value;
                onChange({ ...value, hints: next });
              }}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export function PiecesEditor({
  items,
  onChange,
}: {
  items: AdminCase["cluePieces"];
  onChange: (next: AdminCase["cluePieces"]) => void;
}) {
  function addPiece() {
    onChange([
      ...items,
      {
        id: uid("clue"),
        label: "Manh mối mới",
        sourceEvidenceId: "evidence",
        content: "Nội dung chi tiết của manh mối...",
        icon: "file",
        colorTag: "brass",
      },
    ]);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-[#c9a24b]">
          Mảnh ghép bằng chứng ({items.length}) — ID tự sinh duy nhất
        </span>
        <button type="button" onClick={addPiece} className={addBtnClass}>
          + Thêm mảnh ghép
        </button>
      </div>

      {items.map((piece, idx) => (
        <div key={piece.id} className={cardClass}>
          <div className="flex items-center justify-between border-b border-[#72573a]/50 pb-2">
            <strong className="font-mono text-xs text-[#ddb75f]">
              ID: {piece.id}
            </strong>
            <button
              type="button"
              onClick={() =>
                items.length > 1 && onChange(items.filter((_, i) => i !== idx))
              }
              disabled={items.length <= 1}
              className={removeBtnClass}
            >
              Xóa
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              <span>Nhãn hiển thị</span>
              <input
                className={inputClass}
                value={piece.label}
                onChange={(e) =>
                  onChange(
                    items.map((item, i) =>
                      i === idx ? { ...item, label: e.target.value } : item,
                    ),
                  )
                }
              />
            </label>
            <label className={labelClass}>
              <span>Nguồn vật chứng</span>
              <input
                className={inputClass}
                value={piece.sourceEvidenceId}
                onChange={(e) =>
                  onChange(
                    items.map((item, i) =>
                      i === idx
                        ? { ...item, sourceEvidenceId: e.target.value }
                        : item,
                    ),
                  )
                }
              />
            </label>
          </div>
          <label className={labelClass}>
            <span>Nội dung manh mối</span>
            <textarea
              rows={2}
              className={inputClass}
              value={piece.content}
              onChange={(e) =>
                onChange(
                  items.map((item, i) =>
                    i === idx ? { ...item, content: e.target.value } : item,
                  ),
                )
              }
            />
          </label>
        </div>
      ))}
    </div>
  );
}

export function CoopEditor({
  value,
  onChange,
}: {
  value: AdminCase["coop"];
  onChange: (next: AdminCase["coop"]) => void;
}) {
  return (
    <div className={`${cardClass} max-w-md`}>
      <label className={labelClass}>
        <span>Số người chơi tối đa (2–8)</span>
        <input
          type="number"
          min={2}
          max={8}
          className={inputClass}
          value={value.maxPlayers}
          onChange={(e) =>
            onChange({ ...value, maxPlayers: Math.max(2, Math.min(8, Number(e.target.value))) })
          }
        />
      </label>
      <label className="flex items-center gap-2 font-sans text-sm text-[#eadcc2]">
        <input
          type="checkbox"
          checked={value.shareCluesByDefault}
          onChange={(e) =>
            onChange({ ...value, shareCluesByDefault: e.target.checked })
          }
        />
        <span>Tự động đồng bộ manh mối đã ghim giữa các người chơi</span>
      </label>
    </div>
  );
}
