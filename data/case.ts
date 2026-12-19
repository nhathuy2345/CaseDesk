export type Rank = "S" | "A" | "B" | "C";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type PublicationStatus = "DRAFT" | "PUBLISHED";

export type Clue = {
  id: string;
  label: string;
  detail: string;
};

export type VerdictQuestion = {
  prompt: string;
  type: "text" | "choice";
  choices?: string[];
  acceptedAnswers?: string[];
};

export type CipherPuzzleData = {
  type: "IMAGE_PIECES" | "CAESAR" | "NUMBER_LOCK";
  puzzleData: string;
  answer: string;
  rewardCluePieceId: string;
  hints: [string, string, string];
};

export type CaseData = {
  slug: string;
  code: string;
  title: string;
  difficulty: Difficulty;
  publicationStatus: PublicationStatus;
  summary: string;
  chat: {
    title: string;
    entries: { side: "them" | "us"; time: string; text: string }[];
  };
  polaroid: {
    frontLabel: string;
    claim: string;
    exif: { label: string; value: string }[];
    clue: Clue;
  };
  bank: {
    transfers: { stage: string; amount: number; hidden?: boolean }[];
    internalNote: string;
    internalNoteHidden?: boolean;
    clue: Clue;
  };
  document: {
    criminalRecord: string;
    motive: string;
    dnaResult: string;
    preliminaryConclusion: string;
    clue: Clue;
  };
  hints: string[];
  questions: VerdictQuestion[];
  cipherPuzzle?: CipherPuzzleData;
  interrogations?: {
    clueId: string;
    suspectId?: string;
    reaction: string;
    bonusClue?: Clue;
  }[];
  suspects?: {
    id: string;
    name: string;
    role: string;
    status: "Đang nghi vấn" | "Cần đối chiếu" | "Đã loại trừ";
    testimony: { id: string; time: string; text: string }[];
  }[];
  crimeScene?: {
    hotspots: {
      id: string;
      label: string;
      description: string;
      x: number;
      y: number;
      clue: Clue;
    }[];
  };
  verdict?: {
    suspectId: string;
    resolutionChoices: string[];
    correctResolution: string;
    evidenceId: string;
  };
  evidenceBoard?: {
    links: { id: string; fromId: string; toId: string; valid: boolean }[];
    hypotheses: {
      id: string;
      text: string;
      confidence: string;
      author: string;
    }[];
  };
  report: {
    summary: string;
    timeline: string[];
  };
};

export const phantomCase: CaseData = {
  slug: "hop-dong-vo-hinh",
  code: "HS-2023/NA-04",
  title: "Hợp đồng Vô hình",
  difficulty: "HARD",
  publicationStatus: "PUBLISHED",
  summary:
    "Tháng 10/2022, vợ chồng ông N (47 tuổi) và bà T (45 tuổi) trình báo chuyển tổng cộng nhiều đợt tiền cho một môi giới qua nhóm kín để tìm người mang thai hộ. Đến ngày sinh nở, đối tượng liên tục trì hoãn giao trẻ. Hãy kiểm tra vật chứng để làm rõ sự thật.",
  chat: {
    title: "Hỗ trợ Hiếm muộn 24h",
    entries: [
      {
        side: "them",
        time: "08:14",
        text:
          "Cam kết thụ tinh nhân tạo sinh con trai trọn gói 700 triệu đồng. Thanh toán theo giai đoạn.",
      },
      {
        side: "us",
        time: "08:18",
        text:
          "Chúng tôi yêu cầu người hiến trứng và người mang thai hộ phải là hai người khác nhau.",
      },
      {
        side: "them",
        time: "09:02",
        text: "Đã lấy trứng.",
      },
      {
        side: "them",
        time: "09:05",
        text: "Đã cấy phôi.",
      },
      {
        side: "them",
        time: "10:21",
        text: "Em bé sắp chào đời.",
      },
      {
        side: "us",
        time: "11:36",
        text: "Chúng tôi muốn gặp trực tiếp người mang thai hộ.",
      },
      {
        side: "them",
        time: "11:38",
        text:
          "Người mang thai hộ không đồng ý gặp mặt. Không thể bố trí cuộc gặp.",
      },
    ],
  },
  polaroid: {
    frontLabel: "BÉ TRAI / ẢNH GỬI QUA ZALO",
    claim: "Con ông N vừa chào đời",
    exif: [
      { label: "Ngày chụp", value: "18/10/2022 06:42" },
      { label: "Ngày tải về", value: "22/11/2022 23:18" },
      { label: "Thiết bị", value: "Galaxy A32 — khác thiết bị báo cáo" },
      {
        label: "Dấu vết mạng",
        value: "Ảnh được lưu lại từ mạng; không có dữ liệu camera gốc",
      },
    ],
    clue: {
      id: "photo-metadata",
      label: "Ảnh bé trai",
      detail: "Ngày chụp/tải về không khớp; ảnh lưu từ mạng",
    },
  },
  bank: {
    transfers: [
      { stage: "Đặt cọc & xét nghiệm tinh trùng", amount: 120000000 },
      { stage: "Báo đã lấy trứng & cấy phôi", amount: 190000000 },
      { stage: "Báo dưỡng thai tháng thứ 5", amount: 150000000 },
      { stage: "Báo chuẩn bị sinh", amount: 100000000 },
    ],
    internalNote:
      "Người hiến trứng đầu tiên sức khỏe không đạt — hủy lấy trứng. Từ mốc này không có bất kỳ chi phí y tế nào phát sinh.",
    internalNoteHidden: true,
    clue: {
      id: "bank-total",
      label: "Sao kê",
      detail: "4 đợt chuyển khoản, tổng 560.000.000 VNĐ",
    },
  },
  document: {
    criminalRecord:
      "Bị TAND TP. Hà Nội tuyên phạt 15 tháng tù về tội Tổ chức mang thai hộ nhằm mục đích thương mại, nhưng đang được hoãn thi hành án do nuôi con nhỏ.",
    motive:
      "Nguyên nhân phát sinh ý định chiếm đoạt: áp lực nợ nần từ đầu tư thua lỗ trên mạng.",
    dnaResult:
      "Kết quả giám định ADN: Không có quan hệ huyết thống với ông N.",
    preliminaryConclusion:
      "Từ dữ liệu tài chính, giao tiếp và giám định khoa học, có dấu hiệu lừa đảo chiếm đoạt tài sản.",
    clue: {
      id: "dna",
      label: "Giám định ADN",
      detail: "Không có quan hệ huyết thống với ông N",
    },
  },
  hints: [
    "Đối chiếu tổng các đợt chuyển khoản trong sao kê.",
    "Tìm mốc nội bộ ghi rõ không còn chi phí y tế nào phát sinh.",
    "Kết quả giám định ADN là bằng chứng khoa học trực tiếp bác bỏ lời nói dối.",
  ],
  questions: [
    {
      prompt: "Tổng số tiền nạn nhân đã chuyển và bị chiếm đoạt là bao nhiêu?",
      type: "text",
      acceptedAnswers: [
        "560 triệu",
        "560tr",
        "560000000",
        "560.000.000",
        "560 triệu đồng",
      ],
    },
    {
      prompt:
        "Bước ngoặt nào khiến nghi phạm từ môi giới thật nảy sinh ý định lừa đảo?",
      type: "choice",
      acceptedAnswers: ["Không tìm được người hiến trứng đủ sức khỏe"],
      choices: [
        "Không tìm được người hiến trứng đủ sức khỏe",
        "Người mang thai hộ yêu cầu tăng phí",
        "Gia đình nạn nhân từ chối thanh toán",
        "Bệnh viện báo không thể thụ tinh nhân tạo",
      ],
    },
    {
      prompt:
        "Bằng chứng khoa học nào lật tẩy hoàn toàn lời nói dối về đứa bé?",
      type: "choice",
      acceptedAnswers: ["Kết quả giám định ADN"],
      choices: [
        "Kết quả giám định ADN",
        "Ảnh Polaroid",
        "Sao kê ngân hàng",
        "Tin nhắn Zalo",
      ],
    },
  ],
  report: {
    summary:
      "Hồ sơ xác định hành vi lừa đảo chiếm đoạt tài sản theo chuỗi suy luận từ dữ liệu tài chính, giao tiếp và giám định khoa học.",
    timeline: [
      "Tháng 10/2022: Vợ chồng ông N và bà T liên hệ môi giới qua nhóm kín.",
      "Nghi phạm cam kết thụ tinh nhân tạo sinh con trai trọn gói 700 triệu đồng.",
      "Nạn nhân chuyển tổng cộng 560.000.000 VNĐ theo 4 giai đoạn.",
      "Người hiến trứng đầu tiên sức khỏe không đạt; không tìm được người hiến trứng đủ sức khỏe.",
      "Từ mốc này, không có chi phí y tế nào phát sinh nhưng nghi phạm tiếp tục dựng kịch bản.",
      "Nghi phạm báo đã lấy trứng, cấy phôi và em bé sắp chào đời.",
      "Nạn nhân yêu cầu gặp người mang thai hộ nhưng bị từ chối.",
      "Ảnh bé trai được gửi qua Zalo; metadata cho thấy ảnh được tải về từ mạng và không khớp thời điểm sinh.",
      "Giám định ADN xác định không có quan hệ huyết thống với ông N.",
      "Kết luận: Khởi tố vụ án Lừa đảo chiếm đoạt tài sản.",
    ],
  },
};

export function normalizeAnswer(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\u00a0]/g, " ");
}
