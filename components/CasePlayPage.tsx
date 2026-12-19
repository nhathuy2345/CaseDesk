"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CaseData, Clue, Rank } from "@/data/case";
import {
  adaptCaseToPuzzlePieces,
  adaptCaseToSuspects,
  clueFromPiece,
} from "@/lib/case-adapter";
import { postAnalyticsEvent } from "@/lib/analytics-client";
import {
  playPaperFlip,
  playPinClick,
  playStampThud,
} from "@/lib/detective-audio";
import CaseCover from "./CaseCover";
import CaseHeader from "./CaseHeader";
import type { CoopRole } from "./CoopPresence";
import FocalProgressBar from "./FocalProgressBar";
import DossierFolderNav, {
  isFolderAllowedForRole,
  type DossierFolder,
} from "./DossierFolderNav";
import CrimeSceneView from "./CrimeSceneView";
import SuspectTestimony from "./SuspectTestimony";
import SecretDocuments from "./SecretDocuments";
import CipherPuzzle from "./CipherPuzzle";
import EvidenceBoard from "./EvidenceBoard";
import DetectiveDesk from "./DetectiveDesk";

type SavedProgress = { solved: boolean; rank: Rank };

export default function CasePlayPage({ slug }: { slug: string }) {
  const [caseData, setCaseData] = useState<CaseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [opened, setOpened] = useState(false);
  const [pinned, setPinned] = useState<Clue[]>([]);
  const [solved, setSolved] = useState(false);
  const [rank, setRank] = useState<Rank>("C");
  const [currentStep, setCurrentStep] = useState(0);
  const [activeFolder, setActiveFolder] = useState<DossierFolder>("board");
  const [completedFolders, setCompletedFolders] = useState<
    Partial<Record<DossierFolder, boolean>>
  >({ overview: true });
  const [storageError, setStorageError] = useState("");
  const [coopRole, setCoopRole] = useState<CoopRole>("ALL");
  const [twistDismissed, setTwistDismissed] = useState(false);
  const [interrogationHits, setInterrogationHits] = useState(0);
  const [roomOverride, setRoomOverride] = useState<string | null>(null);
  const [onlineCount, setOnlineCount] = useState(1);
  const [clientId] = useState(
    () => `detective-${Math.random().toString(36).slice(2, 10)}`,
  );
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roleParam = params.get("role");
    if (roleParam === "FIELD" || roleParam === "ARCHIVE") {
      setCoopRole(roleParam);
    }
    const roomParam = params.get("room");
    if (roomParam) {
      setRoomOverride(roomParam);
    }
  }, []);

  useEffect(() => {
    async function loadCase() {
      try {
        const response = await fetch(
          `/api/cases/${encodeURIComponent(slug)}`,
          { cache: "no-store" },
        );
        if (!response.ok) throw new Error("Không thể nạp hồ sơ từ máy chủ.");
        const payload = (await response.json()) as { case?: CaseData };
        if (!payload.case) throw new Error("Dữ liệu hồ sơ không hợp lệ.");
        setCaseData(payload.case);

        const storedPins = localStorage.getItem(`casedesk-pinned-${slug}`);
        if (storedPins) setPinned(JSON.parse(storedPins) as Clue[]);
        const storedProgress = localStorage.getItem(`casedesk-progress-${slug}`);
        if (storedProgress) {
          const progress = JSON.parse(storedProgress) as Partial<SavedProgress>;
          setSolved(Boolean(progress.solved));
          if (progress.rank) setRank(progress.rank);
        }
      } catch (loadError) {
        setCaseData(null);
        setStorageError(
          loadError instanceof Error
            ? loadError.message
            : "Không thể nạp hồ sơ điều tra.",
        );
      } finally {
        setLoading(false);
      }
    }
    void loadCase();
  }, [slug]);

  useEffect(() => {
    if (!caseData) return;
    const playKey = `casedesk-analytics-play-${slug}`;
    try {
      if (sessionStorage.getItem(playKey)) return;
      sessionStorage.setItem(playKey, "1");
    } catch {
      // Tracking is optional and must not interrupt gameplay.
    }
    void postAnalyticsEvent({ event: "case_play", slug }).catch(
      () => undefined,
    );
  }, [caseData, slug]);

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return;
    const channel = new BroadcastChannel(`casedesk-room-${slug}`);
    channelRef.current = channel;
    channel.onmessage = (event) => {
      if (event.data?.type !== "pins") return;
      const next = event.data.pins as Clue[];
      setPinned(next);
      localStorage.setItem(`casedesk-pinned-${slug}`, JSON.stringify(next));
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [slug]);

  const activeRoomCode = useMemo(() => {
    if (roomOverride) return roomOverride;
    if (!caseData) return "";
    return `CD-${caseData.code.replace(/[^A-Z0-9]/gi, "").slice(-6)}`;
  }, [caseData, roomOverride]);

  useEffect(() => {
    if (!activeRoomCode) return;
    let active = true;

    async function pollRoom() {
      try {
        const res = await fetch(
          `/api/coop/${encodeURIComponent(activeRoomCode)}?slug=${encodeURIComponent(slug)}&clientId=${encodeURIComponent(clientId)}&role=${coopRole}`,
          { cache: "no-store" },
        );
        if (!res.ok || !active) return;
        const payload = (await res.json()) as {
          room?: {
            pinned?: Clue[];
            currentStep?: number;
            solved?: boolean;
            rank?: Rank;
            onlineCount?: number;
          };
        };
        const room = payload.room;
        if (!room || !active) return;
        if (typeof room.onlineCount === "number") setOnlineCount(room.onlineCount);
        if (Array.isArray(room.pinned) && room.pinned.length > 0) {
          setPinned((prev) =>
            prev.length === room.pinned!.length &&
            prev.every((p, idx) => p.id === room.pinned![idx]?.id)
              ? prev
              : room.pinned!,
          );
        }
        if (typeof room.currentStep === "number") {
          setCurrentStep((prev) => (room.currentStep! > prev ? room.currentStep! : prev));
        }
        if (room.solved && room.rank) {
          setSolved(true);
          setRank(room.rank);
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời khi đồng bộ Co-op.
      }
    }

    void pollRoom();
    const timer = window.setInterval(() => void pollRoom(), 2500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeRoomCode, slug, clientId, coopRole]);

  async function pushCoopState(patch: {
    pinned?: Clue[];
    currentStep?: number;
    solved?: boolean;
    rank?: Rank;
  }) {
    if (!activeRoomCode) return;
    try {
      await fetch(`/api/coop/${encodeURIComponent(activeRoomCode)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          clientId,
          role: coopRole,
          ...patch,
        }),
      });
    } catch {
      // Bỏ qua lỗi mạng tạm thời khi đồng bộ Co-op.
    }
  }

  function savePins(next: Clue[]) {
    setPinned(next);
    try {
      localStorage.setItem(`casedesk-pinned-${slug}`, JSON.stringify(next));
      channelRef.current?.postMessage({ type: "pins", pins: next });
      void pushCoopState({ pinned: next });
    } catch {
      setStorageError("Không thể lưu manh mối đã ghim.");
    }
  }

  function togglePin(clue: Clue) {
    playPinClick();
    const exists = pinned.some((item) => item.id === clue.id);
    savePins(
      exists ? pinned.filter((item) => item.id !== clue.id) : [...pinned, clue],
    );
  }

  const pieces = useMemo(
    () => (caseData ? adaptCaseToPuzzlePieces(caseData) : []),
    [caseData],
  );
  const suspects = useMemo(
    () => (caseData ? adaptCaseToSuspects(caseData) : []),
    [caseData],
  );
  const pinnedPieces = useMemo(() => {
    const regularPieces = pieces.filter((piece) =>
      pinned.some((clue) => clue.id === piece.id),
    );
    const cipherClue = pinned.find((clue) =>
      clue.id.startsWith("cipher-unlocked-"),
    );
    if (!cipherClue) return regularPieces;
    return [
      ...regularPieces,
      {
        id: cipherClue.id,
        label: cipherClue.label,
        detail: cipherClue.detail,
        source: "Mật thư 05",
        kind: "document" as const,
      },
    ];
  }, [pieces, pinned]);
  const cipherConnected = pinned.some((clue) =>
    clue.id.startsWith("cipher-unlocked-"),
  );

  useEffect(() => {
    if (!caseData) return;
    setCompletedFolders((current) => ({
      ...current,
      overview: true,
      scene: pinned.length > 0,
      testimony: interrogationHits > 0,
      documents: pinned.some(
        (clue) => clue.id === caseData.document.clue.id,
      ),
      cipher: cipherConnected,
    }));
  }, [caseData, pinned, interrogationHits, cipherConnected]);

  const navigateFolder = useCallback((folder: DossierFolder) => {
    setActiveFolder(folder);
  }, []);

  const handleStepChange = useCallback(
    (step: number) => {
      setCurrentStep(step);
      if (step === 1) navigateFolder("documents");
      if (step === 2) navigateFolder("cipher");
    },
    [navigateFolder],
  );

  if (loading) {
    return <main className="case-loading">Đang mở hồ sơ...</main>;
  }

  if (!caseData) {
    return (
      <main className="case-loading">
        <section>
          <strong>Không tìm thấy vụ án</strong>
          <Link href="/">Quay về trang chủ</Link>
        </section>
      </main>
    );
  }

  if (!opened) {
    return <CaseCover caseData={caseData} rank={solved ? rank : undefined} onOpen={() => setOpened(true)} />;
  }

  const roomCode = activeRoomCode || `CD-${caseData.code.replace(/[^A-Z0-9]/gi, "").slice(-6)}`;
  const folderAllowed = isFolderAllowedForRole(activeFolder, coopRole);
  const showPlotTwist = currentStep >= 1 && !solved && !twistDismissed;

  return (
    <main className="detective-desk-shell">
      <CaseHeader
        caseData={caseData}
        solved={solved}
        rank={rank}
        roomCode={roomCode}
        coopRole={coopRole}
        onlineCount={onlineCount}
        onCoopRoleChange={setCoopRole}
      />
      <FocalProgressBar
        questions={caseData.questions}
        currentStep={currentStep}
        solved={solved}
      />
      {storageError && <p className="desk-storage-error">{storageError}</p>}

      {showPlotTwist && (
        <div className="mx-auto mb-4 flex max-w-[1380px] flex-wrap items-center justify-between gap-3 rounded border border-[#9e2a2b] bg-[#9e2a2b]/15 px-4 py-3 text-[#f3e6ce]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#efaaa5]">
              Tình tiết bất ngờ · Cập nhật sau Trọng điểm {currentStep}
            </span>
            <p className="mt-1 font-sans text-sm text-[#e5d4b0]">
              Phòng kỹ thuật vừa đối chiếu được manh mối mới:{" "}
              <strong>{caseData.bank.internalNote}</strong>
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                navigateFolder(currentStep >= 2 ? "cipher" : "documents");
                setTwistDismissed(true);
              }}
              className="rounded border border-[#c9a24b] bg-[#c9a24b] px-3 py-1.5 font-sans text-xs font-semibold text-[#1e140d]"
            >
              Kiểm tra ngay
            </button>
            <button
              type="button"
              onClick={() => setTwistDismissed(true)}
              className="rounded border border-[#72573a] px-3 py-1.5 font-sans text-xs text-[#cbb99c]"
            >
              Đã rõ
            </button>
          </div>
        </div>
      )}

      <div className="detective-workspace">
        <aside className="evidence-rail">
          <div className="evidence-rail-heading">
            <span>Vật chứng & hồ sơ</span>
            <strong>Chọn bề mặt điều tra</strong>
          </div>
          <DossierFolderNav
            active={activeFolder}
            coopRole={coopRole}
            onChange={(folder) => {
              playPaperFlip();
              navigateFolder(folder);
            }}
          />
          <div className="collected-clues">
            <span>Mảnh ghép đã thu thập</span>
            <strong>{pinned.length}/{pieces.length}</strong>
            {pinnedPieces.slice(0, 4).map((piece) => (
              <button
                key={piece.id}
                type="button"
                onClick={() => togglePin(clueFromPiece(piece))}
              >
                {piece.label}
              </button>
            ))}
          </div>
        </aside>

        <section className="dossier-content">
          {!folderAllowed ? (
            <section className="dossier-page rounded border border-[#72573a] bg-[#24170f] p-8 text-center text-[#eadcc2]">
              <span className="font-mono text-xs uppercase tracking-widest text-[#c9a24b]">
                Phân vai Co-op bất đối xứng
              </span>
              <h2 className="mt-2 font-serif text-2xl font-semibold">
                Hồ sơ này thuộc quyền phụ trách của đồng đội
              </h2>
              <p className="mx-auto mt-2 max-w-md font-sans text-sm leading-relaxed text-[#cbb99c]">
                Bạn đang ở chế độ{" "}
                <strong>
                  {coopRole === "FIELD"
                    ? "Vai A (Hiện trường & Lời khai)"
                    : "Vai B (Tài liệu & Mật thư)"}
                </strong>
                . Hãy trao đổi với bạn chơi qua Bảng điều tra hoặc chuyển về
                Toàn quyền nếu bạn đang chơi một mình.
              </p>
              <button
                type="button"
                onClick={() => setCoopRole("ALL")}
                className="mt-4 rounded border border-[#c9a24b] bg-[#c9a24b] px-4 py-2 font-sans text-xs font-semibold text-[#1e140d]"
              >
                Mở khóa Toàn quyền (Chơi đơn)
              </button>
            </section>
          ) : (
            <>
              {activeFolder === "overview" && (
                <section className="overview dossier-page dossier-case-file">
                  <div className="dossier-page-heading">
                    <span>Hồ sơ điều tra / Tổng quan</span>
                    <h2>{caseData.title}</h2>
                  </div>
                  <div className="case-file-summary">
                    <span className="case-file-tag">TÓM TẮT VỤ ÁN</span>
                    <p>{caseData.summary}</p>
                  </div>
                  <div className="case-file-mission">
                    <span>MỤC TIÊU Điều TRA</span>
                    <strong>Ghép bằng chứng, xác định động cơ và khép án.</strong>
                    <div>
                      <i>01</i>
                      <p>Quan sát hiện trường và đối chiếu lời khai.</p>
                    </div>
                    <div>
                      <i>02</i>
                      <p>Đối chiếu tài liệu, dòng tiền và mật thư.</p>
                    </div>
                    <div>
                      <i>03</i>
                      <p>Chốt kết luận bằng chuỗi lập luận có bằng chứng.</p>
                    </div>
                  </div>
                  <div className="case-file-meta">
                    <span><small>Mã hồ sơ</small>{caseData.code}</span>
                    <span><small>Mức độ</small>{caseData.difficulty}</span>
                    <span><small>Trọng điểm</small>{caseData.questions.length}</span>
                  </div>
                </section>
              )}
              {activeFolder === "scene" && (
                <CrimeSceneView
                  caseData={caseData}
                  onPin={togglePin}
                  pinnedIds={pinned.map((item) => item.id)}
                />
              )}
              {activeFolder === "testimony" && (
                <SuspectTestimony
                  caseData={caseData}
                  pinned={pinned}
                  slug={slug}
                  onPin={togglePin}
                  onInterrogateHit={setInterrogationHits}
                />
              )}
              {activeFolder === "documents" && (
                <SecretDocuments
                  caseData={caseData}
                  slug={slug}
                  pinnedIds={pinned.map((item) => item.id)}
                  pinnedCount={pinned.length}
                  interrogationHits={interrogationHits}
                  onPin={togglePin}
                />
              )}
              {activeFolder === "cipher" && (
                <CipherPuzzle
                  caseData={caseData}
                  slug={slug}
                  onUnlock={(clue) => {
                    togglePin(clue);
                    navigateFolder("board");
                  }}
                />
              )}
              {activeFolder === "board" && (
                <EvidenceBoard
                  pieces={pinnedPieces.length ? pinnedPieces : pieces}
                  suspects={suspects}
                  slug={slug}
                  initialBoard={caseData.evidenceBoard}
                />
              )}
            </>
          )}
        </section>

        <aside className="detective-side-panel">
          <DetectiveDesk
            caseData={caseData}
            slug={slug}
            interrogationHits={interrogationHits}
            cipherConnected={cipherConnected}
            pinnedClues={pinned}
            completedFolders={completedFolders}
            onNavigateFolder={navigateFolder}
            onStepChange={(step) => {
              handleStepChange(step);
              if (step > 0) void pushCoopState({ currentStep: step });
            }}
            onSolved={(earnedRank) => {
              playStampThud();
              setSolved(true);
              setRank(earnedRank);
              void pushCoopState({ solved: true, rank: earnedRank });
              void postAnalyticsEvent({
                event: "case_solved",
                slug,
                rank: earnedRank,
              }).catch(() => undefined);
            }}
            onReset={() => {
              setSolved(false);
              setRank("C");
              setCurrentStep(0);
              setPinned([]);
              setInterrogationHits(0);
              setTwistDismissed(false);
              setActiveFolder("board");
            }}
          />
        </aside>
      </div>
    </main>
  );
}
