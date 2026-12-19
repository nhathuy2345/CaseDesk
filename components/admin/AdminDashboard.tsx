"use client";

import { useEffect, useMemo, useState } from "react";
import type { AdminCase } from "@/lib/admin-case-schema";
import {
  createBlankAdminCase,
  getAdminCaseErrors,
  validateAdminCase,
} from "@/lib/admin-case-schema";
import { adaptAdminCaseToLegacyCase } from "@/lib/admin-case-adapter";
import CaseCover from "@/components/CaseCover";
import EvidenceArtifacts from "@/components/EvidenceArtifacts";
import DetectiveDesk from "@/components/DetectiveDesk";
import {
  CipherEditor,
  CoopEditor,
  CoverMetaEditor,
  CrimeSceneEditor,
  DocumentsEditor,
  FocalPointsEditor,
  PiecesEditor,
  SuspectsEditor,
  VerdictEditor,
} from "./AdminSectionEditors";

type EditorTab =
  | "common"
  | "answers"
  | "focal"
  | "verdict"
  | "scene"
  | "suspects"
  | "documents"
  | "cipher"
  | "pieces"
  | "board"
  | "coop";

type FeedbackItem = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
};

type AnalyticsPayload = {
  totalVisits: number;
  todayVisits: number;
  totalPlays: number;
  totalSolved: number;
  completionRate: number;
  cases: {
    slug: string;
    title: string;
    plays: number;
    solved: number;
    completionRate: number;
    ranks: Record<"S" | "A" | "B" | "C", number>;
  }[];
  daily: {
    date: string;
    visits: number;
    plays: number;
    solved: number;
  }[];
  storageMode: "redis" | "local";
};

type CaseFilter = "ALL" | "PUBLISHED" | "DRAFT" | "DELETED";

function JsonEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const [text, setText] = useState(JSON.stringify(value, null, 2));
  const [error, setError] = useState("");

  useEffect(() => {
    setText(JSON.stringify(value, null, 2));
  }, [value]);

  function update(next: string) {
    setText(next);
    try {
      onChange(JSON.parse(next));
      setError("");
    } catch {
      setError("JSON chưa hợp lệ.");
    }
  }

  return (
    <label className="admin-json-editor">
      <span>{label}</span>
      <textarea value={text} onChange={(event) => update(event.target.value)} />
      {error && <small>{error}</small>}
    </label>
  );
}

function runLogicAudit(caseData: AdminCase): string[] {
  const issues = [...getAdminCaseErrors(caseData)];
  const pieceIds = caseData.cluePieces.map((p) => p.id);
  const duplicatePieces = pieceIds.filter((id, i) => pieceIds.indexOf(id) !== i);
  if (duplicatePieces.length > 0) {
    issues.push(`Trùng ID mảnh ghép: ${Array.from(new Set(duplicatePieces)).join(", ")}`);
  }

  return runLogicAuditRemaining(caseData, issues, pieceIds);
}

function AnswerKeyView({ caseData }: { caseData: AdminCase }) {
  const [visible, setVisible] = useState(false);
  const suspect = caseData.suspects.find(
    (item) => item.id === caseData.verdict.suspectId,
  );
  const evidence = caseData.cluePieces.find(
    (item) => item.id === caseData.verdict.evidenceId,
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#72573a] bg-[#1e140d] p-4">
        <div>
          <strong className="font-serif text-sm text-[#ddb75f]">
            Bảng đáp án từng phần
          </strong>
          <p className="mt-1 font-sans text-xs text-[#bda98b]">
            Chỉ dành cho quản trị viên. Nội dung được tổng hợp từ hồ sơ hiện tại.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="rounded border border-[#c9a24b] px-3 py-1.5 font-mono text-[10px] uppercase text-[#ddb75f]"
        >
          {visible ? "Ẩn đáp án" : "Xem đáp án"}
        </button>
      </div>

      {!visible ? (
        <p className="rounded border border-[#72573a]/70 bg-[#1e140d] p-5 text-center font-sans text-sm text-[#bda98b]">
          Nhấn “Xem đáp án” để hiển thị đáp án của từng phần.
        </p>
      ) : (
        <>
          <article className="rounded border border-[#72573a] bg-[#1e140d] p-4">
            <h3 className="font-serif text-lg text-[#f3e6ce]">Trọng điểm</h3>
            <div className="mt-3 space-y-3">
              {caseData.focalPoints.map((point) => (
                <div
                  key={point.id}
                  className="rounded border border-[#72573a]/70 p-3"
                >
                  <span className="font-mono text-[10px] uppercase text-[#c9a24b]">
                    Trọng điểm #{point.order}
                  </span>
                  <p className="mt-1 font-sans text-sm text-[#eadcc2]">
                    {point.question}
                  </p>
                  <p className="mt-2 font-sans text-xs text-[#bda98b]">
                    Đáp án chấp nhận:
                  </p>
                  <strong className="font-sans text-sm text-[#ddb75f]">
                    {point.acceptedAnswers.join(" / ") || "Chưa có đáp án"}
                  </strong>
                  <p className="mt-2 font-sans text-xs text-[#bda98b]">
                    Giải thích:
                  </p>
                  <p className="font-sans text-sm text-[#eadcc2]">
                    {point.solutionExplanation}
                  </p>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded border border-[#72573a] bg-[#1e140d] p-4">
            <h3 className="font-serif text-lg text-[#f3e6ce]">Mật thư</h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#bda98b]">
                  Đáp án giải mã
                </dt>
                <dd className="mt-1 font-serif text-xl text-[#ddb75f]">
                  {caseData.cipherPuzzle.answer || "Chưa có đáp án"}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#bda98b]">
                  Loại mật thư
                </dt>
                <dd className="mt-1 font-sans text-sm text-[#eadcc2]">
                  {caseData.cipherPuzzle.type}
                </dd>
              </div>
            </dl>
          </article>

          <article className="rounded border border-[#72573a] bg-[#1e140d] p-4">
            <h3 className="font-serif text-lg text-[#f3e6ce]">
              Kết luận cuối cùng
            </h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#bda98b]">
                  Nghi phạm đúng
                </dt>
                <dd className="mt-1 font-sans text-sm text-[#ddb75f]">
                  {suspect
                    ? `${suspect.name} · ${suspect.role}`
                    : "Chưa cấu hình"}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#bda98b]">
                  Hướng giải quyết đúng
                </dt>
                <dd className="mt-1 font-sans text-sm text-[#ddb75f]">
                  {caseData.verdict.correctResolution || "Chưa cấu hình"}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#bda98b]">
                  Bằng chứng then chốt
                </dt>
                <dd className="mt-1 font-sans text-sm text-[#ddb75f]">
                  {evidence
                    ? `${evidence.label} · ${evidence.id}`
                    : "Chưa cấu hình"}
                </dd>
              </div>
            </dl>
          </article>
        </>
      )}
    </section>
  );
}

function AnalyticsView({
    data,
    loading,
    error,
    onRefresh,
  }: {
    data: AnalyticsPayload | null;
    loading: boolean;
    error: string;
    onRefresh: () => void;
  }) {
    const maxDaily = Math.max(
      1,
      ...(data?.daily.flatMap((item) => [item.visits, item.plays, item.solved]) ??
        [1]),
    );

    return (
      <section className="rounded border border-[#72573a] bg-[#24170f] p-5 text-[#eadcc2]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#72573a]/60 pb-3">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
              Trung tâm giám sát
            </span>
            <h2 className="mt-1 font-serif text-xl font-semibold">
              Thống kê người truy cập &amp; lượt chơi
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-[#72573a] px-2 py-1 font-mono text-[10px] text-[#bda98b]">
              {data?.storageMode === "redis"
                ? "Redis Connected"
                : "Local Mode"}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="rounded border border-[#c9a24b] px-3 py-1.5 font-sans text-xs text-[#ddb75f]"
            >
              {loading ? "Đang tải..." : "Làm mới số liệu"}
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded border border-[#9e2a2b] bg-[#9e2a2b]/10 px-3 py-2 font-mono text-xs text-[#efaaa5]">
            {error}
          </p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Lượt truy cập", data?.totalVisits ?? 0],
            ["Truy cập hôm nay", data?.todayVisits ?? 0],
            ["Tổng lượt chơi", data?.totalPlays ?? 0],
            [
              "Đã phá án (tỷ lệ %)",
              `${data?.totalSolved ?? 0} (${data?.completionRate ?? 0}%)`,
            ],
          ].map(([label, value]) => (
            <article
              key={label}
              className="rounded border border-[#72573a] bg-[#1e140d] p-4"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#bda98b]">
                {label}
              </span>
              <strong className="mt-2 block font-serif text-3xl text-[#ddb75f]">
                {value}
              </strong>
            </article>
          ))}
        </div>

        <section className="mt-5 rounded border border-[#72573a] bg-[#1e140d] p-4">
          <h3 className="font-serif text-lg text-[#f3e6ce]">
            7 ngày gần nhất
          </h3>
          <div className="mt-4 flex h-52 items-end gap-3 border-b border-[#72573a] pb-2">
            {(data?.daily ?? []).map((item) => (
              <div
                key={item.date}
                className="flex min-w-0 flex-1 items-end justify-center gap-1"
                title={`${item.date}: ${item.visits} truy cập / ${item.plays} chơi / ${item.solved} phá án`}
              >
                {[
                  ["visits", item.visits, "bg-[#c9a24b]"],
                  ["plays", item.plays, "bg-[#7a5c3b]"],
                  ["solved", item.solved, "bg-[#a8c790]"],
                ].map(([key, value, color]) => (
                  <span
                    key={key}
                    className={`block w-2 rounded-t ${color}`}
                    style={{ height: `${(Number(value) / maxDaily) * 100}%` }}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-3 text-[10px] text-[#bda98b]">
            <span>● Truy cập</span>
            <span>● Chơi</span>
            <span>● Phá án</span>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-2 text-center font-mono text-[9px] text-[#846f55]">
            {(data?.daily ?? []).map((item) => (
              <span key={item.date}>
                {new Date(`${item.date}T00:00:00`).toLocaleDateString("vi-VN", {
                  day: "2-digit",
                  month: "2-digit",
                })}
              </span>
            ))}
          </div>
        </section>

        <section className="mt-5 overflow-x-auto rounded border border-[#72573a]">
          <table className="w-full border-collapse text-left">
            <thead className="bg-[#1e140d] font-mono text-[10px] uppercase tracking-wider text-[#c9a24b]">
              <tr>
                <th className="p-3">Tên hồ sơ</th>
                <th className="p-3">Lượt chơi</th>
                <th className="p-3">Lượt phá án</th>
                <th className="p-3">Tỷ lệ hoàn thành</th>
                <th className="p-3">Phân bố Rank (S/A/B/C)</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm">
              {(data?.cases ?? []).map((item) => (
                <tr key={item.slug} className="border-t border-[#72573a]/60">
                  <td className="p-3 font-serif font-semibold">{item.title}</td>
                  <td className="p-3">{item.plays}</td>
                  <td className="p-3">{item.solved}</td>
                  <td className="p-3">{item.completionRate}%</td>
                  <td className="p-3 font-mono text-xs text-[#ddb75f]">
                    {item.ranks.S}/{item.ranks.A}/{item.ranks.B}/{item.ranks.C}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(data?.cases.length ?? 0) === 0 && (
            <p className="p-5 text-center font-sans text-sm text-[#bda98b]">
              Chưa có dữ liệu lượt chơi.
            </p>
          )}
        </section>
      </section>
    );
}

function runLogicAuditRemaining(
  caseData: AdminCase,
  issues: string[],
  pieceIds: string[],
) {
  const pieceSet = new Set(pieceIds);
  for (const hs of caseData.crimeScene.hotspots) {
    if (!pieceSet.has(hs.cluePieceId)) {
      issues.push(`Điểm nóng "${hs.label}" trỏ tới cluePieceId không tồn tại (${hs.cluePieceId}).`);
    }
  }
  if (!pieceSet.has(caseData.cipherPuzzle.rewardCluePieceId)) {
    issues.push(
      `Mật thư trỏ tới rewardCluePieceId không tồn tại (${caseData.cipherPuzzle.rewardCluePieceId}).`,
    );
  }
  for (const fp of caseData.focalPoints) {
    if (fp.acceptedAnswers.length === 0) {
      issues.push(`Trọng điểm #${fp.order} chưa có đáp án chấp nhận.`);
    }
    if (new Set(fp.hints.map((h) => h.trim())).size < 3) {
      issues.push(`Trọng điểm #${fp.order} có gợi ý bị trùng lặp.`);
    }
  }
  if (caseData.secretDocuments.ledger.rows.length === 0) {
    issues.push("Sao kê giao dịch chưa có dòng dữ liệu nào.");
  }
  if (
    caseData.verdict.suspectId &&
    !caseData.suspects.some(
      (suspect) => suspect.id === caseData.verdict.suspectId,
    )
  ) {
    issues.push("Kết luận trỏ tới nghi phạm không tồn tại.");
  }
  if (
    caseData.verdict.evidenceId &&
    !pieceSet.has(caseData.verdict.evidenceId)
  ) {
    issues.push("Kết luận trỏ tới bằng chứng không tồn tại.");
  }
  if (
    caseData.verdict.correctResolution &&
    !caseData.verdict.resolutionChoices.includes(
      caseData.verdict.correctResolution,
    )
  ) {
    issues.push("Hướng giải quyết đúng không nằm trong danh sách phương án.");
  }
  return issues;
}

export default function AdminDashboard() {
  const [cases, setCases] = useState<AdminCase[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AdminCase | null>(null);
  const [tab, setTab] = useState<EditorTab>("common");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [idea, setIdea] = useState("");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD">("MEDIUM");
  const [genre, setGenre] = useState("Tự do");
  const [focusSection, setFocusSection] = useState<
    "ALL" | "cipher" | "suspects" | "documents" | "focal"
  >("ALL");
  const [suspectCount, setSuspectCount] = useState(2);
  const [focalCount, setFocalCount] = useState(3);
  const [generating, setGenerating] = useState(false);
  const [preview, setPreview] = useState(false);
  const [previewOpened, setPreviewOpened] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [caseFilter, setCaseFilter] = useState<CaseFilter>("ALL");
  const [adminView, setAdminView] = useState<
    "editor" | "feedback" | "analytics"
  >("editor");
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackTopic, setFeedbackTopic] = useState("ALL");
  const [showRawJson, setShowRawJson] = useState(false);
  const [analyticsData, setAnalyticsData] =
    useState<AnalyticsPayload | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  async function loadCases() {
    try {
      const response = await fetch("/api/admin/cases?includeDeleted=true");
      const payload = (await response.json()) as { cases?: AdminCase[]; error?: string };
      if (!response.ok || !payload.cases) throw new Error(payload.error);
      setCases(payload.cases);
      if (!draft && payload.cases.length > 0) {
        setSelectedId(payload.cases[0].id);
        setDraft(structuredClone(payload.cases[0]));
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Không thể nạp vụ án.");
    }
  }

  async function loadFeedback() {
    setFeedbackLoading(true);
    try {
      const response = await fetch("/api/admin/feedback", { cache: "no-store" });
      const payload = (await response.json()) as {
        feedback?: FeedbackItem[];
        error?: string;
      };
      if (!response.ok || !payload.feedback) throw new Error(payload.error);
      setFeedbackList(payload.feedback);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Không thể tải danh sách phản hồi.",
      );
    } finally {
      setFeedbackLoading(false);
    }

  }

  async function loadAnalytics() {
    setAnalyticsLoading(true);
    setAnalyticsError("");
    try {
      const response = await fetch("/api/analytics", { cache: "no-store" });
      const payload = (await response.json()) as AnalyticsPayload & {
        error?: string;
      };
      if (!response.ok) throw new Error(payload.error);
      setAnalyticsData(payload);
    } catch (loadError) {
      setAnalyticsError(
        loadError instanceof Error
          ? loadError.message
          : "Không thể tải dữ liệu thống kê.",
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }

  useEffect(() => {
    void loadCases();
  }, []);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((item) => {
      if (caseFilter === "PUBLISHED" && (item.deletedAt || item.status !== "PUBLISHED")) {
        return false;
      }
      if (
        caseFilter === "DRAFT" &&
        (item.deletedAt || item.status === "PUBLISHED")
      ) {
        return false;
      }
      if (caseFilter === "DELETED" && !item.deletedAt) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [cases, searchQuery, caseFilter]);

  const filteredFeedback = useMemo(() => {
    if (feedbackTopic === "ALL") return feedbackList;
    return feedbackList.filter((item) => item.topic === feedbackTopic);
  }, [feedbackList, feedbackTopic]);

  function updateDraft(patch: Partial<AdminCase>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
  }

  function selectCase(caseData: AdminCase) {
    setSelectedId(caseData.id);
    setDraft(structuredClone(caseData));
    setTab("common");
    setAdminView("editor");
    setError("");
    setStatus("");
  }

  function createCase() {
    setSelectedId(null);
    setDraft(createBlankAdminCase());
    setTab("common");
    setAdminView("editor");
    setStatus("Đã tạo hồ sơ nháp mới.");
  }

  function cloneCase() {
    if (!draft) return;
    const clone = structuredClone(draft);
    const suffix = Date.now().toString(36).slice(-4);
    clone.id = `${clone.id}-copy-${suffix}`;
    clone.code = `${clone.code}-COPY`;
    clone.title = `${clone.title} (Bản sao)`;
    clone.status = "DRAFT";
    clone.deletedAt = undefined;
    setSelectedId(null);
    setDraft(clone);
    setStatus("Đã nhân bản hồ sơ. Nhấn Lưu hồ sơ để tạo bản ghi mới.");
  }

  async function saveDraft() {
    if (!draft) return;
    const errors = runLogicAudit(draft);
    if (errors.length > 0) {
      setError(`Hồ sơ chưa hợp lệ:\n${errors[0]}`);
      return;
    }
    try {
      const response = await fetch(
        selectedId
          ? `/api/admin/cases/${encodeURIComponent(selectedId)}`
          : "/api/admin/cases",
        {
          method: selectedId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        },
      );
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error);
      setSelectedId(draft.id);
      setStatus("Đã lưu hồ sơ.");
      setError("");
      await loadCases();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Không thể lưu.");
    }
  }

  async function softDelete() {
    if (!selectedId || !window.confirm("Xóa mềm vụ án này?")) return;
    try {
      const response = await fetch(
        `/api/admin/cases/${encodeURIComponent(selectedId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) throw new Error("Không thể xóa vụ án.");
      setStatus("Đã xóa mềm vụ án.");
      setDraft(null);
      setSelectedId(null);
      await loadCases();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Không thể xóa.");
    }
  }

  async function togglePublish() {
    if (!draft || !selectedId) return;
    const nextStatus = draft.status === "PUBLISHED" ? "IN_RESEARCH" : "PUBLISHED";
    if (nextStatus === "PUBLISHED") {
      const issues = runLogicAudit(draft);
      if (issues.length > 0) {
        setError(`Không thể xuất bản vì còn lỗi logic:\n${issues.join("\n")}`);
        return;
      }
    }
    try {
      const response = await fetch(
        `/api/admin/cases/${encodeURIComponent(selectedId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      if (!response.ok) throw new Error("Không thể đổi trạng thái xuất bản.");
      setDraft({ ...draft, status: nextStatus });
      setStatus(nextStatus === "PUBLISHED" ? "Đã xuất bản." : "Đã gỡ xuất bản.");
      await loadCases();
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Không thể xuất bản.");
    }
  }

  async function generateWithAi() {
    setGenerating(true);
    setError("");
    try {
      const response = await fetch("/api/admin/generate-case", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea,
          difficulty,
          genre,
          focusSection,
          suspectCount,
          focalCount,
          currentCase: focusSection !== "ALL" && draft ? draft : undefined,
        }),
      });
      const payload = (await response.json()) as {
        case?: AdminCase;
        error?: string;
        details?: string[];
      };
      if (!response.ok || !payload.case) {
        throw new Error(payload.error ?? "AI không tạo được hồ sơ.");
      }
      setDraft(payload.case);
      if (focusSection === "ALL") setSelectedId(null);
      setTab("common");
      setStatus("AI đã tạo bản xem trước. Hãy kiểm tra logic trước khi lưu.");
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : "Không thể gọi AI.");
    } finally {
      setGenerating(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  function validateDraft() {
    if (!draft) return;
    const errors = runLogicAudit(draft);
    if (errors.length === 0) {
      setStatus("Kiểm tra logic & schema: Đạt 100% — sẵn sàng xuất bản.");
      setError("");
    } else {
      setError(errors.join("\n"));
    }
  }

  const previewCase =
    draft && validateAdminCase(draft) ? adaptAdminCaseToLegacyCase(draft) : null;

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div>
          <span>CASEDESK / HỒ SƠ MẬT</span>
          <h1>Sổ Lưu Trữ Điều Tra Cấp Cao</h1>
        </div>
        <div className="admin-header-actions">
          <button
            type="button"
            onClick={() => setAdminView("editor")}
            className={adminView === "editor" ? "admin-primary" : ""}
          >
            Biên tập vụ án
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminView("feedback");
              void loadFeedback();
            }}
            className={adminView === "feedback" ? "admin-primary" : ""}
          >
            Phản hồi ({feedbackList.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminView("analytics");
              void loadAnalytics();
            }}
            className={adminView === "analytics" ? "admin-primary" : ""}
          >
            THỐNG KÊ
          </button>
          <button type="button" onClick={() => setPreview(true)} disabled={!previewCase}>
            Xem trước
          </button>
          <button type="button" onClick={() => void logout()}>
            Đăng xuất
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-sidebar-title">
            <span>Danh sách vụ án</span>
            <strong>{filteredCases.length}/{cases.length}</strong>
          </div>
          <button type="button" className="admin-primary" onClick={createCase}>
            + Tạo vụ án thủ công
          </button>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tên, mã hồ sơ..."
            className="mt-2 w-full rounded border border-[#72573a] bg-[#1e140d] px-3 py-2 font-sans text-xs text-[#eadcc2]"
          />
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {(
              [
                ["ALL", "Tất cả"],
                ["PUBLISHED", "Đã xuất bản"],
                ["DRAFT", "Nháp / Nghiên cứu"],
                ["DELETED", "Đã xóa"],
              ] as [CaseFilter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setCaseFilter(value)}
                className={`rounded border px-2 py-1 font-mono text-[10px] ${
                  caseFilter === value
                    ? "border-[#c9a24b] bg-[#c9a24b]/20 text-[#ddb75f]"
                    : "border-[#72573a]/60 text-[#bda98b]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="admin-case-list">
            {filteredCases.map((caseData) => (
              <button
                key={caseData.id}
                type="button"
                onClick={() => selectCase(caseData)}
                className={selectedId === caseData.id ? "is-active" : ""}
              >
                <span>{caseData.code}</span>
                <strong>{caseData.title}</strong>
                <small>
                  {caseData.deletedAt
                    ? "Đã xóa mềm"
                    : caseData.status === "PUBLISHED"
                      ? "Đã xuất bản"
                      : caseData.status === "IN_RESEARCH"
                        ? "Đang điều tra"
                        : "Nháp"}
                </small>
              </button>
            ))}
          </div>
        </aside>

        <section className="admin-main">
          {adminView === "analytics" ? (
            <AnalyticsView
              data={analyticsData}
              loading={analyticsLoading}
              error={analyticsError}
              onRefresh={() => void loadAnalytics()}
            />
          ) : adminView === "feedback" ? (
            <section className="rounded border border-[#72573a] bg-[#24170f] p-5 text-[#eadcc2]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#72573a]/60 pb-3">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
                    Hòm thư người chơi
                  </span>
                  <h2 className="mt-1 font-serif text-xl font-semibold">
                    Phản hồi &amp; Góp ý vụ án
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={feedbackTopic}
                    onChange={(e) => setFeedbackTopic(e.target.value)}
                    className="rounded border border-[#72573a] bg-[#1e140d] px-3 py-1.5 font-sans text-xs text-[#eadcc2]"
                  >
                    <option value="ALL">Tất cả chủ đề</option>
                    <option value="Góp ý gameplay">Góp ý gameplay</option>
                    <option value="Báo lỗi">Báo lỗi</option>
                    <option value="Hợp tác">Hợp tác</option>
                    <option value="Khác">Khác</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void loadFeedback()}
                    className="rounded border border-[#c9a24b] px-3 py-1.5 font-sans text-xs text-[#ddb75f]"
                  >
                    Làm mới
                  </button>
                </div>
              </div>

              {feedbackLoading ? (
                <p className="py-8 text-center font-mono text-xs text-[#bda98b]">
                  Đang tải phản hồi...
                </p>
              ) : filteredFeedback.length === 0 ? (
                <p className="py-8 text-center font-sans text-sm text-[#bda98b]">
                  Chưa có phản hồi nào.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {filteredFeedback.map((fb) => (
                    <article
                      key={fb.id}
                      className="rounded border border-[#72573a]/70 bg-[#1e140d] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <strong className="font-serif text-sm text-[#f3e6ce]">
                            {fb.name}
                          </strong>
                          <span className="font-mono text-[11px] text-[#bda98b]">
                            ({fb.email})
                          </span>
                          <span className="rounded border border-[#c9a24b]/50 px-2 py-0.5 font-mono text-[10px] text-[#ddb75f]">
                            {fb.topic}
                          </span>
                        </div>
                        <time className="font-mono text-[11px] text-[#846f55]">
                          {new Date(fb.createdAt).toLocaleString("vi-VN")}
                        </time>
                      </div>
                      <p className="mt-2 font-sans text-sm leading-relaxed text-[#e5d4b0]">
                        {fb.message}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIdea(fb.message);
                          setAdminView("editor");
                          setStatus("Đã chép nội dung phản hồi vào ô ý tưởng AI.");
                        }}
                        className="mt-3 rounded border border-[#72573a] px-2.5 py-1 font-sans text-xs text-[#ddb75f] hover:border-[#c9a24b]"
                      >
                        Dùng làm ý tưởng cho AI
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <>
              <section className="admin-ai-panel">
                <div>
                  <span>AI Case Writer / Gemini</span>
                  <h2>Tạo hoặc nâng cấp vụ án bằng ý tưởng</h2>
                </div>
                <textarea
                  value={idea}
                  onChange={(event) => setIdea(event.target.value)}
                  placeholder="Nhập chủ đề, bối cảnh, nhân vật và dữ kiện (tối thiểu 20 ký tự)..."
                />
                <div className="admin-ai-controls">
                  <label>
                    <span>Độ khó</span>
                    <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)}>
                      <option>EASY</option>
                      <option>MEDIUM</option>
                      <option>HARD</option>
                    </select>
                  </label>
                  <label>
                    <span>Thể loại</span>
                    <select value={genre} onChange={(event) => setGenre(event.target.value)}>
                      <option>Tự do</option>
                      <option>Tài chính / Lừa đảo</option>
                      <option>Án mạng phòng kín</option>
                      <option>Công nghệ / Dữ liệu</option>
                      <option>Mạo danh / Bắt cóc</option>
                    </select>
                  </label>
                  <label>
                    <span>Phạm vi AI</span>
                    <select
                      value={focusSection}
                      onChange={(event) =>
                        setFocusSection(event.target.value as typeof focusSection)
                      }
                    >
                      <option value="ALL">Tạo vụ án mới</option>
                      <option value="cipher" disabled={!draft}>Viết lại Mật thư</option>
                      <option value="suspects" disabled={!draft}>Làm giàu Lời khai</option>
                      <option value="documents" disabled={!draft}>Viết lại Tài liệu mật</option>
                      <option value="focal" disabled={!draft}>Viết lại Trọng điểm</option>
                    </select>
                  </label>
                  <label>
                    <span>Nghi phạm</span>
                    <input type="number" min="1" max="6" value={suspectCount} onChange={(event) => setSuspectCount(Number(event.target.value))} />
                  </label>
                  <label>
                    <span>Trọng điểm</span>
                    <input type="number" min="1" max="6" value={focalCount} onChange={(event) => setFocalCount(Number(event.target.value))} />
                  </label>
                  <button type="button" onClick={() => void generateWithAi()} disabled={generating}>
                    {generating ? "Đang tạo..." : "+ Tạo bằng AI"}
                  </button>
                </div>
              </section>

              {status && <p className="admin-status">{status}</p>}
              {error && <p className="admin-error">{error}</p>}

              {draft ? (
                <section className="admin-editor">
                  <nav className="admin-tabs">
                    {([
                      ["common", "Tổng quan"],
                      ["answers", "Đáp án từng phần"],
                      ["focal", "Trọng điểm"],
                      ["verdict", "Kết luận"],
                      ["scene", "Hiện trường"],
                      ["suspects", "Nghi phạm"],
                      ["documents", "Tài liệu bí mật"],
                      ["cipher", "Mật thư"],
                      ["pieces", "Mảnh ghép"],
                      ["board", "Bảng điều tra"],
                      ["coop", "Co-op"],
                    ] as [EditorTab, string][]).map(([id, label]) => (
                      <button key={id} type="button" onClick={() => setTab(id)} className={tab === id ? "is-active" : ""}>
                        {label}
                      </button>
                    ))}
                  </nav>

                  <div className="admin-editor-body">
                    {tab === "common" && (
                      <div className="admin-form-grid">
                        <label><span>ID / slug</span><input value={draft.id} onChange={(event) => updateDraft({ id: event.target.value })} /></label>
                        <label><span>Mã hồ sơ</span><input value={draft.code} onChange={(event) => updateDraft({ code: event.target.value })} /></label>
                        <label><span>Tên vụ án</span><input value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} /></label>
                        <label><span>Trạng thái</span><select value={draft.status} onChange={(event) => updateDraft({ status: event.target.value as AdminCase["status"] })}><option>DRAFT</option><option>IN_RESEARCH</option><option>PUBLISHED</option></select></label>
                        <label><span>Con dấu</span><select value={draft.stamp} onChange={(event) => updateDraft({ stamp: event.target.value as AdminCase["stamp"] })}><option>CONFIDENTIAL</option><option>RESOLVED</option></select></label>
                        <label><span>Độ khó</span><select value={draft.difficulty} onChange={(event) => updateDraft({ difficulty: event.target.value as AdminCase["difficulty"] })}><option>EASY</option><option>MEDIUM</option><option>HARD</option></select></label>
                        <label><span>Phút dự kiến</span><input type="number" value={draft.estimatedMinutes} onChange={(event) => updateDraft({ estimatedMinutes: Number(event.target.value) })} /></label>
                        <label className="admin-span-two"><span>Tóm tắt</span><textarea value={draft.summary} onChange={(event) => updateDraft({ summary: event.target.value })} /></label>
                        <CoverMetaEditor value={draft.coverMeta} onChange={(coverMeta) => updateDraft({ coverMeta })} />
                      </div>
                    )}

                    {tab === "answers" && <AnswerKeyView caseData={draft} />}

                    {tab === "focal" && (
                      <FocalPointsEditor
                        items={draft.focalPoints}
                        onChange={(focalPoints) => updateDraft({ focalPoints })}
                      />
                    )}
                    {tab === "verdict" && (
                      <VerdictEditor
                        value={draft.verdict}
                        suspects={draft.suspects}
                        cluePieces={draft.cluePieces}
                        onChange={(verdict) => updateDraft({ verdict })}
                      />
                    )}
                    {tab === "scene" && (
                      <CrimeSceneEditor
                        value={draft.crimeScene}
                        cluePieces={draft.cluePieces}
                        onChange={(crimeScene) => updateDraft({ crimeScene })}
                      />
                    )}
                    {tab === "suspects" && (
                      <SuspectsEditor
                        items={draft.suspects}
                        onChange={(suspects) => updateDraft({ suspects })}
                      />
                    )}
                    {tab === "documents" && (
                      <DocumentsEditor
                        value={draft.secretDocuments}
                        onChange={(secretDocuments) => updateDraft({ secretDocuments })}
                      />
                    )}
                    {tab === "cipher" && (
                      <CipherEditor
                        value={draft.cipherPuzzle}
                        cluePieces={draft.cluePieces}
                        onChange={(cipherPuzzle) => updateDraft({ cipherPuzzle })}
                      />
                    )}
                    {tab === "pieces" && (
                      <PiecesEditor
                        items={draft.cluePieces}
                        onChange={(cluePieces) => updateDraft({ cluePieces })}
                      />
                    )}
                    {tab === "board" && (
                      <JsonEditor
                        label="Bảng điều tra (Liên kết & Giả thuyết mẫu)"
                        value={draft.evidenceBoard}
                        onChange={(value) =>
                          updateDraft({ evidenceBoard: value as AdminCase["evidenceBoard"] })
                        }
                      />
                    )}
                    {tab === "coop" && (
                      <CoopEditor
                        value={draft.coop}
                        onChange={(coop) => updateDraft({ coop })}
                      />
                    )}

                    {tab !== "board" && (
                      <div className="mt-5 border-t border-[#72573a]/50 pt-3">
                        <button
                          type="button"
                          onClick={() => setShowRawJson((v) => !v)}
                          className="font-mono text-[11px] text-[#bda98b] hover:text-[#ddb75f]"
                        >
                          {showRawJson ? "▾ Ẩn JSON toàn bộ hồ sơ" : "▸ Chế độ JSON nâng cao"}
                        </button>
                        {showRawJson && (
                          <div className="mt-3">
                            <JsonEditor
                              label="JSON toàn bộ hồ sơ"
                              value={draft}
                              onChange={(value) => setDraft(value as AdminCase)}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="admin-editor-actions">
                    <button type="button" onClick={validateDraft}>
                      Kiểm tra logic &amp; hợp lệ
                    </button>
                    <button type="button" onClick={cloneCase}>Nhân bản</button>
                    <button type="button" onClick={() => void softDelete()} disabled={!selectedId}>Xóa mềm</button>
                    <button type="button" onClick={() => void saveDraft()} className="admin-primary">Lưu hồ sơ</button>
                    <button type="button" onClick={() => void togglePublish()} disabled={!selectedId}>
                      {draft.status === "PUBLISHED" ? "Gỡ xuất bản" : "Xuất bản"}
                    </button>
                  </div>
                </section>
              ) : (
                <section className="admin-empty">Chọn hồ sơ hoặc tạo mới để bắt đầu.</section>
              )}
            </>
          )}
        </section>
      </div>

      {preview && previewCase && (
        <div className="admin-preview-overlay">
          <button type="button" className="admin-preview-close" onClick={() => setPreview(false)}>Đóng preview</button>
          {!previewOpened ? (
            <CaseCover caseData={previewCase} onOpen={() => setPreviewOpened(true)} />
          ) : (
            <div className="admin-preview-workspace">
              <EvidenceArtifacts
                caseData={previewCase}
                slug={previewCase.slug}
                pinnedIds={[]}
                pinnedCount={0}
                interrogationHits={0}
                previewMode
                onPin={() => undefined}
              />
              <DetectiveDesk
                caseData={previewCase}
                slug={previewCase.slug}
                cipherConnected
                pinnedClues={[
                  previewCase.polaroid.clue,
                  previewCase.bank.clue,
                  previewCase.document.clue,
                  ...previewCase.chat.entries.map((entry, index) => ({
                    id: `preview-chat-${index}`,
                    label: `Lời khai ${index + 1}`,
                    detail: entry.text,
                  })),
                ]}
                completedFolders={{
                  overview: true,
                  scene: true,
                  testimony: true,
                  documents: true,
                  cipher: true,
                }}
              />
            </div>
          )}
        </div>
      )}
    </main>
  );
}
