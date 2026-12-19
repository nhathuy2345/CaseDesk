"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CaseData, Difficulty, Rank } from "@/data/case";

type Progress = Record<string, { solved: boolean; rank: Rank }>;

const difficultyLabels: Record<Difficulty, string> = {
  EASY: "Dễ",
  MEDIUM: "Trung bình",
  HARD: "Khó",
};

const deskFeatures = [
  {
    id: "scene",
    number: "01",
    tabTitle: "Khám nghiệm hiện trường",
    tabSubtitle: "Soi từng điểm nóng & dấu vết ban đầu",
    tag: "HIỆN TRƯỜNG • HOTSPOT",
    badge: "Quan sát trực quan",
    title: "Lục soát hiện trường, thu thập vật chứng gốc",
    description:
      "Mỗi vụ án mở đầu bằng hiện trường tương tác với nhiều điểm nóng ẩn chứa dấu vết. Nhấp vào từng vị trí để ghi nhận manh mối thô trước khi đối chiếu với lời khai.",
    highlights: [
      {
        label: "Dấu vết ẩn",
        detail: "Phát hiện chi tiết bất thường bị bỏ sót trong biên bản ban đầu.",
      },
      {
        label: "Ghim manh mối",
        detail: "Lưu trực tiếp vật chứng quan trọng lên thanh manh mối để đối chiếu.",
      },
    ],
    tip: "Mẹo điều tra: Đừng vội kết luận từ cái nhìn đầu tiên — một chi tiết nhỏ ở hiện trường thường lật ngược toàn bộ lời khai.",
  },
  {
    id: "chat",
    number: "02",
    tabTitle: "Tin nhắn & Lời khai",
    tabSubtitle: "Lần theo mốc giờ và điểm mâu thuẫn",
    tag: "ĐIỆN THOẠI • LỜI KHAI",
    badge: "Đối chiếu thời gian",
    title: "Đọc đoạn chat và bóc trần lời khai gian dối",
    description:
      "Kiểm tra lịch sử trò chuyện giữa các bên liên quan cùng từng mốc thời gian cụ thể. So sánh lời cam kết trên tin nhắn với diễn biến thực tế để tìm ra kẽ hở.",
    highlights: [
      {
        label: "Dòng thời gian",
        detail: "Từng tin nhắn đều gắn giờ gửi giúp bạn dựng lại trình tự sự việc.",
      },
      {
        label: "Loại trừ nghi phạm",
        detail: "Gạch tên những người có bằng chứng ngoại phạm hợp lệ trên bảng theo dõi.",
      },
    ],
    tip: "Mẹo điều tra: Hãy chú ý những khoảng trống thời gian hoặc lời hứa thay đổi đột ngột giữa các đoạn hội thoại.",
  },
  {
    id: "polaroid",
    number: "03",
    tabTitle: "Ảnh Polaroid & EXIF",
    tabSubtitle: "Lật ảnh xem metadata thiết bị & tọa độ",
    tag: "ẢNH CHỤP • METADATA EXIF",
    badge: "Kiểm chứng ngoại phạm",
    title: "Lật mặt ảnh Polaroid để đọc thông số EXIF thật",
    description:
      "Nghi phạm có thể đưa ra bức ảnh làm bằng chứng ngoại phạm, nhưng dữ liệu EXIF phía sau không biết nói dối: thời gian chụp gốc, thiết bị và thông số kỹ thuật sẽ tố cáo sự dàn dựng.",
    highlights: [
      {
        label: "Lật hai mặt ảnh",
        detail: "Xem tuyên bố của nhân chứng ở mặt trước và thông số EXIF ở mặt sau.",
      },
      {
        label: "Phát hiện giả mạo",
        detail: "Đối chiếu ngày giờ chụp thực tế với thời điểm gây án.",
      },
    ],
    tip: "Mẹo điều tra: Một bức ảnh chụp vào buổi trưa nhưng lại dùng để chứng minh có mặt vào ban đêm là manh mối vàng.",
  },
  {
    id: "ledger",
    number: "04",
    tabTitle: "Sao kê & Tài liệu mật",
    tabSubtitle: "Lần theo dòng tiền, ghi chú ẩn & hồ sơ ADN",
    tag: "TÀI CHÍNH • HỒ SƠ MẬT",
    badge: "Truy vết dòng tiền",
    title: "Rà soát sao kê chuyển khoản và kết quả giám định",
    description:
      "Phân tích từng đợt giao dịch ngân hàng, những ghi chú nội bộ bị che giấu, tiền án tiền sự, động cơ gây án và kết quả xét nghiệm ADN để xác định thủ phạm thực sự.",
    highlights: [
      {
        label: "Giao dịch theo giai đoạn",
        detail: "Theo dõi số tiền chuyển qua từng bước và các khoản bất thường.",
      },
      {
        label: "Hồ sơ mật & ADN",
        detail: "Tổng hợp tiền án, động cơ và kết luận giám định pháp y.",
      },
    ],
    tip: "Mẹo điều tra: Khi tiền đi không khớp với lý do được trình báo, động cơ thật sự thường nằm ngay ở khoản chênh lệch.",
  },
  {
    id: "cipher",
    number: "05",
    tabTitle: "Mật thư & Giải mã",
    tabSubtitle: "Caesar, khóa số, ghép ảnh & gợi ý 3 tầng",
    tag: "MẬT MÃ • THỬ THÁCH",
    badge: "Mở khóa manh mối ẩn",
    title: "Phá giải mật thư để mở mảnh ghép còn thiếu",
    description:
      "Một số vụ án chứa mật thư mã hóa dạng dịch chuyển Caesar, khóa số logic hoặc ghép mảnh hình ảnh. Giải đúng mật mã sẽ mở khóa mảnh chứng cứ ẩn quyết định cục diện.",
    highlights: [
      {
        label: "3 dạng câu đố",
        detail: "Mật mã chữ Caesar, khóa số tổ hợp và ghép mảnh ảnh hiện trường.",
      },
      {
        label: "Hệ thống gợi ý 3 cấp",
        detail: "Mở dần từng tầng gợi ý khi bế tắc mà không làm mất hết thú vị suy luận.",
      },
    ],
    tip: "Mẹo điều tra: Hãy ghi chú các con số hoặc từ khóa lặp lại trong tài liệu — chúng thường là chìa khóa của mật thư.",
  },
  {
    id: "coop",
    number: "06",
    tabTitle: "Trọng điểm & Co-op",
    tabSubtitle: "Phá án cùng bạn bè, nhận xếp hạng S / A / B / C",
    tag: "CO-OP • BÁO CÁO KHÉP ÁN",
    badge: "Đánh giá năng lực",
    title: "Hợp tác phá án và chốt đáp án các Trọng điểm",
    description:
      "Tạo phòng Co-op để bạn bè cùng xem tiến độ theo thời gian thực, thảo luận giả thuyết và lần lượt trả lời các câu hỏi Trọng điểm. Hệ thống chấm hạng S, A, B hoặc C dựa trên độ chính xác.",
    highlights: [
      {
        label: "Phòng điều tra Co-op",
        detail: "Chia sẻ mã phòng để nhiều điều tra viên cùng theo dõi một hồ sơ.",
      },
      {
        label: "Báo cáo khép án",
        detail: "Xem lại toàn bộ dòng thời gian sự thật và thứ hạng sau khi phá án.",
      },
    ],
    tip: "Mẹo điều tra: Hạn chế dùng gợi ý và trả lời chuẩn xác ngay từ lượt đầu để đạt xếp hạng S.",
  },
];

const thinkingSteps = [
  {
    number: "01",
    title: "Quan sát đa lớp",
    text: "Đọc hồ sơ vụ án, soi hiện trường, kiểm tra tin nhắn và thông số EXIF của ảnh Polaroid để không bỏ sót dấu vết nhỏ nhất.",
  },
  {
    number: "02",
    title: "Đối chiếu mâu thuẫn",
    text: "Ghép dòng thời gian giao dịch ngân hàng, lời khai và tài liệu mật để phát hiện những chi tiết tự mâu thuẫn.",
  },
  {
    number: "03",
    title: "Giải mã & Loại trừ",
    text: "Phá mật thư để mở manh mối ẩn, ghim bằng chứng lên bảng và loại trừ từng nghi phạm thiếu động cơ.",
  },
  {
    number: "04",
    title: "Hợp tác & Khép án",
    text: "Thảo luận cùng bạn bè trong phòng Co-op và trả lời chuẩn xác các Trọng điểm để mở khóa báo cáo khép án.",
  },
];

export default function GameLanding({
  cases,
  progress,
}: {
  cases: CaseData[];
  progress: Progress;
}) {
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [sending, setSending] = useState(false);
  const [activeFeatureId, setActiveFeatureId] = useState(deskFeatures[0].id);
  const [isScrolled, setIsScrolled] = useState(false);
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);
  const [caseStats, setCaseStats] = useState<
    Record<string, { totalSolved: number; ranks: Record<Rank, number> }>
  >({});
  const [dailyCase, setDailyCase] = useState<CaseData | null>(null);
  const [dailyDate, setDailyDate] = useState("");

  useEffect(() => {
    fetch("/api/cases/stats", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            statsBySlug?: Record<
              string,
              { totalSolved: number; ranks: Record<Rank, number> }
            >;
          } | null,
        ) => {
          if (payload?.statsBySlug) setCaseStats(payload.statsBySlug);
        },
      )
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (cases.length === 0) {
      setDailyCase(null);
      setDailyDate("");
      return;
    }
    const now = new Date();
    const dayIndex = Math.floor(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000,
    );
    setDailyCase(cases[dayIndex % cases.length]);
    setDailyDate(
      now.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    );
  }, [cases]);

  const activeFeature =
    deskFeatures.find((item) => item.id === activeFeatureId) ?? deskFeatures[0];

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(
      "[data-reveal]:not(.is-visible)",
    );
    if (elements.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.05 },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [cases.length, dailyCase?.slug]);

  function handleHeroMouseMove(event: React.MouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    event.currentTarget.style.setProperty("--mx", `${x.toFixed(1)}%`);
    event.currentTarget.style.setProperty("--my", `${y.toFixed(1)}%`);
  }

  async function submitFeedback(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setFeedbackError("");
    setFeedbackSent(false);

    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          topic: formData.get("topic"),
          message: formData.get("message"),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error);
      form.reset();
      setFeedbackSent(true);
    } catch (error) {
      setFeedbackError(
        error instanceof Error ? error.message : "Không thể gửi phản hồi.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="landing-shell">
      <nav
        className={`landing-nav${isScrolled ? " is-scrolled" : ""}`}
        aria-label="Điều hướng trang chủ"
      >
        <Link href="/" className="landing-brand">
          <span>CASEDESK</span>
          <small>HỒ SƠ MẬT</small>
        </Link>
        <div>
          <a href="#cases">Vụ án</a>
          <a href="#desk">Bàn điều tra</a>
          <a href="#thinking">Tư duy</a>
          <a href="#how">Cách chơi</a>
          <a href="#feedback">Liên hệ</a>
        </div>
      </nav>

      <section className="landing-hero" onMouseMove={handleHeroMouseMove}>
        <div className="hero-spotlight" aria-hidden="true" />
        <div className="hero-grid" aria-hidden="true" />

        <div className="hero-evidence hero-evidence-a" aria-hidden="true">
          <span>BIÊN BẢN #04</span>
          <strong>Lời khai bất nhất</strong>
          <small>Mốc 09:02 không khớp lịch sử chuyển khoản.</small>
          <i />
          <i />
        </div>
        <div className="hero-evidence hero-evidence-b" aria-hidden="true">
          <span>POLAROID • EXIF</span>
          <strong>Ảnh chụp 14:22</strong>
          <small>Thiết bị ghi nhận khác hoàn toàn lời khai.</small>
          <i />
        </div>
        <div className="hero-evidence hero-evidence-c" aria-hidden="true">
          <span>MẬT THƯ CAESAR</span>
          <strong>Dịch khóa +3</strong>
          <small>Giải mã để mở mảnh chứng cứ ẩn.</small>
          <i />
        </div>

        <div className="hero-copy" data-reveal>
          <span className="hero-kicker">
            <i className="hero-status-dot" aria-hidden="true" />
            GAME GIẢI MÃ TRINH THÁM TRỰC TUYẾN
          </span>
          <h1>
            Mỗi bằng chứng
            <br />
            đều cất giấu <em>sự thật.</em>
          </h1>
          <p>
            CaseDesk đưa bạn vào bàn làm việc của một điều tra viên thực thụ:
            khám nghiệm hiện trường, soi thông số EXIF trên ảnh Polaroid, truy
            vết sao kê ngân hàng, giải mật thư và ghép nối manh mối để khép
            từng vụ án hóc búa.
          </p>
          <div className="hero-actions">
            <a href="#cases" className="landing-primary">
              Mở kho hồ sơ vụ án <span>→</span>
            </a>
            <a href="#desk" className="landing-secondary">
              Khám phá bàn điều tra
            </a>
          </div>
          <div className="hero-stats">
            <div>
              <strong>{cases.length}</strong>
              <span>Vụ án đang mở</span>
            </div>
            <div>
              <strong>6 công cụ</strong>
              <span>Hồ sơ &amp; vật chứng</span>
            </div>
            <div>
              <strong>S / A / B / C</strong>
              <span>Xếp hạng phá án</span>
            </div>
            <div>
              <strong>CO-OP</strong>
              <span>Phá án cùng bạn bè</span>
            </div>
          </div>
        </div>
      </section>

      <section id="cases" className="landing-section cases-section">
        <div className="section-heading" data-reveal>
          <div>
            <span>Kho hồ sơ mật</span>
            <h2>Các vụ án hiện có</h2>
          </div>
          <p>
            Chọn một hồ sơ để mở bàn điều tra. Tiến độ, manh mối đã ghim và
            xếp hạng phá án được lưu tự động trên trình duyệt của bạn.
          </p>
        </div>

        {dailyCase && (
          <article
            className="landing-case-card daily-case-card"
            data-reveal
          >
            <div className="case-card-index">
              <span>DAILY</span>
              <small>{dailyDate}</small>
            </div>
            <div className="case-card-stamp">THỬ THÁCH HÀNG NGÀY · 30 PHÚT</div>
            <h3>{dailyCase.title}</h3>
            <p>
              Chỉ một vụ án được chọn mỗi ngày. Hoàn thành trong 30 phút để ghi
              tên vào thử thách hôm nay.
            </p>
            <div className="case-card-meta">
              <span>Mã: {dailyCase.code}</span>
              <span>Độ khó: {difficultyLabels[dailyCase.difficulty]}</span>
              <span>Race Against Time</span>
            </div>
            <Link
              href={`/case/${encodeURIComponent(dailyCase.slug)}?challenge=daily&limit=1800`}
              className="case-card-link"
            >
              Bắt đầu thử thách hôm nay <span>→</span>
            </Link>
          </article>
        )}

        {cases.length === 0 ? (
          <div className="landing-empty" data-reveal>
            Chưa có hồ sơ xuất bản.
          </div>
        ) : (
          <div className="case-card-grid">
            {cases.map((caseData, index) => {
              const caseProgress = progress[caseData.slug];
              const solved = Boolean(caseProgress?.solved);
              return (
                <article
                  key={caseData.slug}
                  className="landing-case-card"
                  data-reveal
                  style={{ "--delay": `${index * 90}ms` } as React.CSSProperties}
                >
                  <div className="case-card-index">
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <small>{caseData.code}</small>
                  </div>
                  <div className="case-card-stamp">
                    {solved ? `ĐÃ GIẢI • HẠNG ${caseProgress?.rank}` : "HỒ SƠ MẬT"}
                  </div>
                  <h3>{caseData.title}</h3>
                  <p>{caseData.summary}</p>
                  <div className="case-card-meta">
                    <span>Độ khó: {difficultyLabels[caseData.difficulty]}</span>
                    <span>{caseData.questions.length} trọng điểm</span>
                    {caseData.cipherPuzzle && <span>Có mật thư</span>}
                    <span>Hỗ trợ Co-op</span>
                    {(caseStats[caseData.slug]?.totalSolved ?? 0) > 0 && (
                      <span>
                        {caseStats[caseData.slug].totalSolved} lượt phá án
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/case/${encodeURIComponent(caseData.slug)}`}
                    className="case-card-link"
                  >
                    {solved ? "Xem lại báo cáo khép án" : "Mở hồ sơ điều tra"}
                    <span>→</span>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section id="desk" className="landing-section desk-preview-section">
        <div className="section-heading" data-reveal>
          <div>
            <span>Bên trong trò chơi</span>
            <h2>Bàn điều tra có gì?</h2>
          </div>
          <p>
            Không chỉ đọc chữ—bạn trực tiếp thao tác trên 6 loại hồ sơ và
            công cụ nghiệp vụ để tìm ra hung thủ và động cơ thật sự.
          </p>
        </div>

        <div className="desk-showcase" data-reveal>
          <div className="desk-tab-list" role="tablist" aria-label="Công cụ điều tra">
            {deskFeatures.map((feature) => {
              const active = feature.id === activeFeature.id;
              return (
                <button
                  key={feature.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`desk-tab${active ? " is-active" : ""}`}
                  onClick={() => setActiveFeatureId(feature.id)}
                >
                  <span className="desk-tab-num">{feature.number}</span>
                  <div>
                    <strong>{feature.tabTitle}</strong>
                    <small>{feature.tabSubtitle}</small>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="desk-stage" role="tabpanel">
            <div key={activeFeature.id} className="desk-stage-card">
              <div className="desk-stage-head">
                <span className="desk-stage-tag">{activeFeature.tag}</span>
                <span className="desk-stage-badge">{activeFeature.badge}</span>
              </div>
              <h3>{activeFeature.title}</h3>
              <p>{activeFeature.description}</p>
              <div className="desk-stage-highlights">
                {activeFeature.highlights.map((item) => (
                  <div key={item.label}>
                    <strong>{item.label}</strong>
                    <span>{item.detail}</span>
                  </div>
                ))}
              </div>
              <div className="desk-stage-tip">{activeFeature.tip}</div>
            </div>
          </div>
        </div>
      </section>

      <section id="thinking" className="landing-section thinking-section">
        <div className="section-heading" data-reveal>
          <div>
            <span>Phương pháp điều tra</span>
            <h2>Game rèn luyện tư duy như thế nào?</h2>
          </div>
          <p>
            Không chỉ đoán mò đáp án—mọi kết luận trong CaseDesk đều đòi hỏi
            bằng chứng xác thực và lập luận chặt chẽ.
          </p>
        </div>
        <div className="thinking-grid">
          {thinkingSteps.map((step, index) => (
            <article
              key={step.number}
              data-reveal
              style={{ "--delay": `${index * 80}ms` } as React.CSSProperties}
            >
              <span>{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="landing-section how-section">
        <div className="section-heading" data-reveal>
          <div>
            <span>Quy trình phá án</span>
            <h2>Cách chơi chi tiết</h2>
          </div>
          <p>
            Mỗi vụ án là một hành trình khép kín từ lúc bóc niêm phong hồ sơ
            đến khi nhận báo cáo khép án.
          </p>
        </div>
        <div className="how-flow">
          {[
            [
              "01",
              "Bóc niêm phong hồ sơ",
              "Đọc tóm tắt vụ án, mã hồ sơ, độ khó và tạo phòng Co-op nếu muốn mời bạn bè cùng điều tra.",
            ],
            [
              "02",
              "Thu thập vật chứng",
              "Đi qua từng mục: Hiện trường, Tin nhắn, Ảnh Polaroid, Sao kê ngân hàng, Tài liệu mật và Mật thư.",
            ],
            [
              "03",
              "Ghim & Loại trừ",
              "Ghim các manh mối đắt giá lên Bảng chứng cứ, đối chiếu lời khai và gạch tên nghi phạm vô tội.",
            ],
            [
              "04",
              "Trả lời Trọng điểm",
              "Chốt đáp án cho từng câu hỏi Trọng điểm (dùng gợi ý khi cần) để mở khóa Báo cáo khép án và xếp hạng.",
            ],
          ].map(([number, title, text], index) => (
            <article
              key={number}
              data-reveal
              style={{ "--delay": `${index * 90}ms` } as React.CSSProperties}
            >
              <span>{number}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="feedback" className="landing-section feedback-section">
        <div className="feedback-copy" data-reveal>
          <span>Liên hệ &amp; Phản hồi</span>
          <h2>Giúp CaseDesk trở nên tốt hơn.</h2>
          <p>
            Gửi báo lỗi, ý tưởng vụ án mới hoặc đề xuất hợp tác. Mọi phản hồi
            được lưu trực tiếp vào hệ thống tiếp nhận của đội ngũ phát triển.
          </p>
          <div className="feedback-note">
            <strong>Phản hồi thường được xem xét trong 24–48 giờ.</strong>
            <span>Không cần đăng nhập tài khoản để gửi góp ý.</span>
          </div>
        </div>
        <form className="feedback-form" onSubmit={submitFeedback} data-reveal>
          <label>
            <span>Họ tên</span>
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              placeholder="Tên của bạn"
            />
          </label>
          <label>
            <span>Email</span>
            <input
              name="email"
              type="email"
              required
              maxLength={160}
              placeholder="ban@example.com"
            />
          </label>
          <label>
            <span>Chủ đề</span>
            <select name="topic" defaultValue="Góp ý gameplay">
              <option>Góp ý gameplay</option>
              <option>Báo lỗi</option>
              <option>Hợp tác</option>
              <option>Khác</option>
            </select>
          </label>
          <label>
            <span>Nội dung</span>
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={3000}
              rows={5}
              placeholder="Hãy mô tả chi tiết góp ý hoặc ý tưởng vụ án của bạn..."
            />
          </label>
          {feedbackSent && (
            <p className="feedback-success">Đã gửi phản hồi. Cảm ơn bạn!</p>
          )}
          {feedbackError && <p className="feedback-error">{feedbackError}</p>}
          <button type="submit" disabled={sending}>
            {sending ? "Đang gửi..." : "Gửi phản hồi"}
          </button>
        </form>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-top">
          <Link href="/" className="landing-brand">
            <span>CASEDESK</span>
            <small>HỒ SƠ MẬT</small>
          </Link>
          <p>Game giải mã trinh thám — tư duy, bằng chứng và sự thật.</p>
          <div className="landing-footer-links">
            <button type="button" onClick={() => setLegalModal("privacy")}>
              Chính sách bảo mật
            </button>
            <button type="button" onClick={() => setLegalModal("terms")}>
              Điều khoản sử dụng
            </button>
            <a href="#cases">Chọn vụ án →</a>
          </div>
        </div>
        <div className="landing-footer-bottom">
          © 2026 CaseDesk VietNam. All rights reserved.
        </div>
      </footer>

      {legalModal && (
        <div
          className="fixed inset-0 z-[120] grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded border border-[#c9a24b]/60 bg-[#24170f] p-6 text-[#eadcc2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#72573a]/60 pb-3">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#c9a24b]">
                  CaseDesk VietNam
                </span>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-[#f3e6ce]">
                  {legalModal === "privacy"
                    ? "Chính sách bảo mật"
                    : "Điều khoản sử dụng"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded border border-[#72573a] px-3 py-1 font-sans text-xs text-[#cbb99c] hover:border-[#c9a24b] hover:text-[#f3e6ce]"
              >
                Đóng
              </button>
            </div>

            {legalModal === "privacy" ? (
              <div className="mt-4 space-y-4 font-sans text-sm leading-relaxed text-[#d6c5a9]">
                <p>
                  Chúng tôi giữ mọi thứ đơn giản và tôn trọng quyền riêng tư của
                  bạn khi trải nghiệm CaseDesk:
                </p>
                <div>
                  <strong className="block text-[#f3e6ce]">
                    1. Không bắt buộc tài khoản
                  </strong>
                  <span>
                    Bạn có thể mở hồ sơ và chơi ngay mà không cần đăng ký hay
                    cung cấp thông tin cá nhân.
                  </span>
                </div>
                <div>
                  <strong className="block text-[#f3e6ce]">
                    2. Tiến độ được lưu ngay trên máy bạn
                  </strong>
                  <span>
                    Ghi chú, manh mối đã ghim, thời gian giải án và xếp hạng
                    được lưu cục bộ trong trình duyệt của bạn. Bạn có thể tự
                    xóa hoặc chơi lại bất cứ lúc nào.
                  </span>
                </div>
                <div>
                  <strong className="block text-[#f3e6ce]">
                    3. Thông tin khi gửi phản hồi
                  </strong>
                  <span>
                    Nếu bạn chủ động gửi góp ý hoặc báo lỗi qua biểu mẫu Liên
                    hệ, chúng tôi chỉ dùng Họ tên, Email và Nội dung để tiếp
                    nhận và cải thiện trò chơi — không bán hay chia sẻ cho bên
                    thứ ba.
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4 font-sans text-sm leading-relaxed text-[#d6c5a9]">
                <p>
                  Khi truy cập và chơi CaseDesk, bạn đồng ý với những quy tắc
                  ngắn gọn sau:
                </p>
                <div>
                  <strong className="block text-[#f3e6ce]">
                    1. Nguồn tư liệu &amp; Tuân thủ pháp luật
                  </strong>
                  <span>
                    Mọi vụ án trong CaseDesk đều được tổng hợp, biên tập từ các
                    thông tin công khai trên các nền tảng mạng xã hội, truyền
                    thông và hoàn toàn tuân thủ theo quy định được cho phép của
                    luật pháp Việt Nam, phục vụ mục đích giải trí và rèn luyện
                    tư duy suy luận.
                  </span>
                </div>
                <div>
                  <strong className="block text-[#f3e6ce]">
                    2. Sử dụng văn minh
                  </strong>
                  <span>
                    Không sử dụng biểu mẫu phản hồi để gửi spam, nội dung vi
                    phạm pháp luật hoặc can thiệp trái phép vào hệ thống.
                  </span>
                </div>
                <div>
                  <strong className="block text-[#f3e6ce]">
                    3. Quyền sở hữu nội dung
                  </strong>
                  <span>
                    Kịch bản vụ án, thiết kế bàn điều tra và mã nguồn hiển thị
                    thuộc quyền quản lý của CaseDesk VietNam. Vui lòng không sao
                    chép vì mục đích thương mại khi chưa có sự đồng ý.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
