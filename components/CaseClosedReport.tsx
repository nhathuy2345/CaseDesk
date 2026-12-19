"use client";

import { useEffect, useState } from "react";
import type { CaseData, Rank } from "@/data/case";

type CaseStats = {
  totalSolved: number;
  ranks: Record<Rank, number>;
  wrongByStep: Record<string, number>;
};

type LeaderboardEntry = {
  playerName: string;
  elapsedSeconds: number;
  rank: Rank;
  completedAt: string;
};

type RankProfile = {
  title: string;
  verdict: string;
  nextRank?: Rank;
  upgradeGoal?: string;
  tips: string[];
};

const rankProfiles: Record<Rank, RankProfile> = {
  S: {
    title: "Điều tra viên Huyền thoại",
    verdict:
      "Bạn đã khép án hoàn hảo mà không cần bất kỳ gợi ý nào. Toàn bộ chuỗi lập luận đều dựa trên quan sát độc lập và đối chiếu vật chứng chính xác.",
    tips: [],
  },
  A: {
    title: "Điều tra viên Sắc bén",
    verdict:
      "Bạn nắm rất chắc mạch vụ án và chỉ cần 1 gợi ý để tháo nút thắt. Chỉ một bước nữa là chạm tới ngưỡng hoàn hảo.",
    nextRank: "S",
    upgradeGoal: "Giảm số gợi ý từ 1 xuống 0 lần để đạt hạng S.",
    tips: [
      "Ghi chép các mốc giờ mâu thuẫn giữa Tin nhắn và thông số EXIF trên ảnh Polaroid vào Sổ tay trước khi mở gợi ý.",
      "Sử dụng máy tính tích hợp trong bàn điều tra để cộng chính xác các đợt chuyển khoản trong Sao kê.",
      "Nếu có Mật thư, hãy kiểm tra lại các con số hoặc từ khóa lặp lại ở Tài liệu mật trước khi nhờ hỗ trợ.",
    ],
  },
  B: {
    title: "Điều tra viên Tiềm năng",
    verdict:
      "Bạn đã ghép nối được các manh mối chính để khép án, tuy nhiên vẫn cần tới 2 gợi ý trong quá trình suy luận.",
    nextRank: "A",
    upgradeGoal: "Giữ số gợi ý ở mức tối đa 1 lần (hạng A) hoặc 0 lần (hạng S).",
    tips: [
      "Ghim các manh mối đắt giá lên Bảng chứng cứ để nhìn bức tranh tổng thể thay vì mở gợi ý quá sớm.",
      "Lật mặt sau của ảnh Polaroid để kiểm tra thông số EXIF và đọc kỹ phần ghi chú nội bộ ẩn trong Sao kê.",
      "Đối chiếu ít nhất 2 nguồn bằng chứng độc lập trước khi chốt đáp án cho từng Trọng điểm.",
    ],
  },
  C: {
    title: "Điều tra viên Tập sự",
    verdict:
      "Bạn đã hoàn thành vụ án nhưng phụ thuộc nhiều vào hệ thống gợi ý hoặc đã mở lời giải trực tiếp.",
    nextRank: "B",
    upgradeGoal:
      "Tránh mở lời giải trực tiếp và giữ số gợi ý dưới 3 lần (2 gợi ý = B, 1 gợi ý = A, 0 gợi ý = S).",
    tips: [
      "Đọc lần lượt toàn bộ các mục: Hiện trường, Tin nhắn, Polaroid, Sao kê và Tài liệu mật trước khi trả lời Trọng điểm.",
      "Dùng tính năng Loại trừ nghi phạm để thu hẹp dần đối tượng khả nghi dựa trên động cơ và bằng chứng ngoại phạm.",
      "Thử giải Mật thư bằng các gợi ý từng tầng hoặc ghi chú giả thuyết ra Sổ tay thay vì bấm Xem lời giải.",
    ],
  },
};

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function CaseClosedReport({
  caseData,
  rank,
  hintsUsed,
  wrongAttempts = 0,
  wrongSteps = [],
  usedSolution = false,
  elapsedSeconds = 0,
  challengeMode = false,
  interrogationHits = 0,
  onRetry,
}: {
  caseData: CaseData;
  rank: Rank;
  hintsUsed: number;
  wrongAttempts?: number;
  wrongSteps?: number[];
  usedSolution?: boolean;
  elapsedSeconds?: number;
  challengeMode?: boolean;
  interrogationHits?: number;
  onRetry?: () => void;
}) {
  const profile = rankProfiles[rank];
  const mistakes: string[] = [];
  const [stats, setStats] = useState<CaseStats | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    fetch(`/api/cases/stats?slug=${encodeURIComponent(caseData.slug)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { stats?: CaseStats } | null) => {
        if (payload?.stats) setStats(payload.stats);
      })
      .catch(() => undefined);

    fetch(`/api/leaderboard?slug=${encodeURIComponent(caseData.slug)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { entries?: LeaderboardEntry[] } | null) => {
        if (payload?.entries) setLeaderboard(payload.entries);
      })
      .catch(() => undefined);
  }, [caseData.slug]);

  function downloadAchievementCard() {
    const canvas = document.createElement("canvas");
    canvas.width = 860;
    canvas.height = 460;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm dark desk background
    ctx.fillStyle = "#1e140d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Aged dossier card
    ctx.fillStyle = "#efe3c8";
    ctx.fillRect(28, 28, canvas.width - 56, canvas.height - 56);
    ctx.strokeStyle = "#9b8058";
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    // Header
    ctx.fillStyle = "#6d502e";
    ctx.font = "600 13px monospace";
    ctx.fillText(`CASEDESK VIETNAM • ${caseData.code}`, 64, 78);

    // Title
    ctx.fillStyle = "#24160e";
    ctx.font = "bold 34px Georgia, serif";
    ctx.fillText(caseData.title.slice(0, 34), 64, 128);

    // Wax seal Rank
    ctx.beginPath();
    ctx.arc(canvas.width - 135, 130, 56, 0, Math.PI * 2);
    ctx.fillStyle = "#9e2a2b";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#e5d4b0";
    ctx.stroke();

    ctx.fillStyle = "#f3e6ce";
    ctx.font = "bold 46px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(rank, canvas.width - 135, 146);
    ctx.textAlign = "left";

    // Subtitle & Metrics
    ctx.fillStyle = "#3f2b1d";
    ctx.font = "600 18px sans-serif";
    ctx.fillText(`Danh hiệu: ${profile.title}`, 64, 180);

    ctx.fillStyle = "#5b4531";
    ctx.font = "15px monospace";
    ctx.fillText(
      `Thời gian: ${formatDuration(elapsedSeconds)}   |   Gợi ý: ${hintsUsed}/3   |   Sai: ${wrongAttempts} lần`,
      64,
      222,
    );

    // Achievements
    ctx.fillStyle = "#6d502e";
    ctx.font = "bold 13px monospace";
    ctx.fillText("HUY HIỆU THÀNH TỰU:", 64, 272);
    ctx.fillStyle = "#2a1b12";
    ctx.font = "15px sans-serif";
    const badgeText =
      achievements.length > 0
        ? achievements.map((a) => `★ ${a.title}`).join("   •   ")
        : "Đã hoàn thành điều tra và khép án thành công";
    ctx.fillText(badgeText.slice(0, 74), 64, 304);

    // Footer
    ctx.fillStyle = "#716b60";
    ctx.font = "12px monospace";
    ctx.fillText("© 2026 CaseDesk VietNam — Hồ sơ đã khép án", 64, 396);

    const link = document.createElement("a");
    link.download = `casedesk-${caseData.slug}-rank-${rank}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  const achievements: { title: string; detail: string }[] = [];
  if (hintsUsed === 0 && !usedSolution) {
    achievements.push({
      title: "Thám tử Độc lập",
      detail: "Hoàn thành vụ án với 0 gợi ý.",
    });
  }
  if (wrongAttempts === 0) {
    achievements.push({
      title: "Chuẩn xác Tuyệt đối",
      detail: "Không trả lời sai Trọng điểm nào.",
    });
  }
  if (elapsedSeconds > 0 && elapsedSeconds <= 180) {
    achievements.push({
      title: "Phá án Thần tốc",
      detail: `Khép án trong ${formatDuration(elapsedSeconds)}.`,
    });
  }
  if (interrogationHits > 0) {
    achievements.push({
      title: "Bậc thầy Chất vấn",
      detail: `Bóc trần ${interrogationHits} sơ hở khi hỏi cung.`,
    });
  }
  if (challengeMode && rank === "S") {
    achievements.push({
      title: "Chinh phục Thử thách",
      detail: "Đạt hạng S trong chế độ Thử thách.",
    });
  }

  if (wrongAttempts > 0) {
    const stepText =
      wrongSteps.length > 0
        ? ` tại Trọng điểm ${wrongSteps.map((s) => s + 1).join(", ")}`
        : "";
    mistakes.push(
      `Trả lời sai ${wrongAttempts} lần${stepText} trước khi tìm ra đáp án chính xác.`,
    );
  }
  if (hintsUsed > 0) {
    mistakes.push(
      `Đã sử dụng ${hintsUsed}/3 gợi ý hỗ trợ trong quá trình phá án.`,
    );
  }
  if (usedSolution) {
    mistakes.push(
      "Đã mở lời giải trực tiếp tại Trọng điểm (tự động tính tối đa 3 gợi ý).",
    );
  }

  return (
    <section className="relative overflow-hidden rounded border border-[#c9a24b]/60 bg-[#24170f] p-5 text-[#eadcc2] shadow-lg">
      <div className="absolute right-4 top-5 rotate-[-6deg] border-2 border-double border-[#c9a24b] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#ddb75f]">
        Đã khép án
      </div>

      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#c9a24b]">
        Biên bản tổng kết phá án
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#72573a]/60 pb-5">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#bda98b]">
            Xếp hạng hiện tại
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="font-serif text-5xl font-bold text-[#ddb75f]">
              {rank}
            </span>
            <span className="font-serif text-base font-semibold text-[#f3e6ce]">
              {profile.title}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 font-mono text-[11px] text-[#cbb99c]">
          <span className="rounded border border-[#72573a]/70 bg-[#1e140d] px-2.5 py-1">
            Gợi ý: {hintsUsed}/3
          </span>
          <span className="rounded border border-[#72573a]/70 bg-[#1e140d] px-2.5 py-1">
            Trả lời sai: {wrongAttempts} lần
          </span>
          {elapsedSeconds > 0 && (
            <span className="rounded border border-[#72573a]/70 bg-[#1e140d] px-2.5 py-1">
              Thời gian: {formatDuration(elapsedSeconds)}
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 rounded border border-[#72573a]/60 bg-[#1e140d]/85 p-4">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
          Đánh giá theo hạng {rank}
        </div>
        <p className="mt-2 font-sans text-sm leading-relaxed text-[#e5d4b0]">
          {profile.verdict}
        </p>
      </div>

      <div className="mt-4 rounded border border-[#72573a]/60 bg-[#1e140d]/85 p-4">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
          Những lỗi ghi nhận khi phá án
        </div>
        {mistakes.length === 0 ? (
          <p className="mt-2 font-sans text-sm leading-relaxed text-[#a8c790]">
            Không ghi nhận sai sót nào — bạn đã giải đúng toàn bộ Trọng điểm ngay
            từ lần đầu và không dùng gợi ý.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-2 font-sans text-sm leading-relaxed text-[#efaaa5]">
            {mistakes.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="shrink-0 text-[#c9a24b]">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {rank !== "S" && profile.nextRank && (
        <div className="mt-4 rounded border border-[#c9a24b]/50 bg-[#c9a24b]/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#ddb75f]">
              Mẹo để đạt hạng {profile.nextRank}
            </span>
            {profile.upgradeGoal && (
              <span className="font-sans text-xs font-medium text-[#f3e6ce]">
                {profile.upgradeGoal}
              </span>
            )}
          </div>
          <ul className="mt-2.5 space-y-2 font-sans text-sm leading-relaxed text-[#e5d4b0]">
            {profile.tips.map((tip) => (
              <li key={tip} className="flex gap-2">
                <span className="shrink-0 text-[#ddb75f]">→</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {achievements.length > 0 && (
        <div className="mt-4 rounded border border-[#72573a]/60 bg-[#1e140d]/85 p-4">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
            Huy hiệu thành tựu đạt được
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {achievements.map((badge) => (
              <div
                key={badge.title}
                className="rounded border border-[#c9a24b]/40 bg-[#2b1d14] px-3 py-2"
              >
                <strong className="block font-serif text-sm text-[#ddb75f]">
                  ★ {badge.title}
                </strong>
                <span className="font-sans text-xs text-[#cbb99c]">
                  {badge.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 border-t border-[#72573a]/60 pt-5">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
          Kết luận &amp; Dòng thời gian vụ án
        </div>
        <p className="mt-2.5 font-sans text-sm leading-7 text-[#e5d4b0]">
          {caseData.report.summary}
        </p>
        <ol className="mt-4 space-y-3">
          {caseData.report.timeline.map((step, index) => (
            <li
              key={step}
              className="flex gap-3 font-sans text-sm leading-6 text-[#cbb99c]"
            >
              <span className="shrink-0 font-mono text-xs font-semibold text-[#ddb75f]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {stats && stats.totalSolved > 0 && (
        <div className="mt-4 rounded border border-[#72573a]/60 bg-[#1e140d]/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
              Thống kê cộng đồng ({stats.totalSolved} lượt phá án)
            </span>
            {Object.keys(stats.wrongByStep).length > 0 && (
              <span className="font-sans text-xs text-[#cbb99c]">
                Trọng điểm hay sai nhất: Trọng điểm{" "}
                {Number(
                  Object.entries(stats.wrongByStep).sort(
                    (a, b) => b[1] - a[1],
                  )[0][0],
                ) + 1}
              </span>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-4 gap-2 font-mono text-xs">
            {(["S", "A", "B", "C"] as Rank[]).map((r) => {
              const count = stats.ranks[r] ?? 0;
              const pct = Math.round((count / stats.totalSolved) * 100);
              return (
                <div
                  key={r}
                  className="rounded border border-[#72573a]/50 bg-[#2b1d14] px-2.5 py-2 text-center"
                >
                  <strong className="block text-[#ddb75f]">Rank {r}</strong>
                  <span className="text-[#cbb99c]">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {leaderboard.length > 0 && (
        <div className="mt-4 rounded border border-[#72573a]/60 bg-[#1e140d]/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
              Bảng xếp hạng tốc độ
            </span>
            <span className="font-sans text-xs text-[#cbb99c]">
              Top 10 · Thời gian ngắn nhất
            </span>
          </div>
          <ol className="mt-3 space-y-2">
            {leaderboard.map((entry, index) => (
              <li
                key={`${entry.playerName}-${entry.completedAt}-${index}`}
                className="flex items-center justify-between gap-3 rounded border border-[#72573a]/40 bg-[#2b1d14] px-3 py-2"
              >
                <span className="font-mono text-xs text-[#ddb75f]">
                  #{index + 1} {entry.playerName}
                </span>
                <span className="font-mono text-xs text-[#e5d4b0]">
                  {formatDuration(entry.elapsedSeconds)} · Rank {entry.rank}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {onRetry && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#72573a]/60 pt-4">
          <span className="font-sans text-xs text-[#bda98b]">
            {rank === "S"
              ? "Muốn thử thách tốc độ hoặc chế độ Khắc nghiệt?"
              : "Muốn làm lại hồ sơ để cải thiện xếp hạng?"}
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadAchievementCard}
              className="rounded border border-[#72573a] bg-[#1e140d] px-4 py-2 font-sans text-xs font-semibold text-[#ddb75f] hover:border-[#c9a24b]"
            >
              Tải thẻ thành tích (.PNG)
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="rounded border border-[#c9a24b] bg-[#c9a24b] px-4 py-2 font-sans text-xs font-semibold text-[#1e140d] hover:bg-[#ddb75f]"
            >
              {rank === "S" ? "Chơi lại vụ án" : "Chơi lại để lấy Rank S"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
