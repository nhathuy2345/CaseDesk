import {
  phantomCase,
  type CaseData,
  type Difficulty,
  type PublicationStatus,
} from "@/data/case";

export const CASE_STORE_KEY = "casedesk-cases";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isDifficulty(value: unknown): value is Difficulty {
  return value === "EASY" || value === "MEDIUM" || value === "HARD";
}

function isPublicationStatus(value: unknown): value is PublicationStatus {
  return value === "DRAFT" || value === "PUBLISHED";
}

function hasStringKeys(
  value: unknown,
  keys: string[],
): value is Record<string, unknown> {
  return (
    isRecord(value) &&
    keys.every((key) => isString(value[key]))
  );
}

export function getCaseValidationErrors(value: unknown): string[] {
  const errors: string[] = [];
  const expectString = (path: string, input: unknown) => {
    if (!isString(input)) errors.push(`${path}: expected string`);
  };
  const expectArray = (path: string, input: unknown) => {
    if (!Array.isArray(input)) errors.push(`${path}: expected array`);
  };

  if (!isRecord(value)) return ["$: expected object"];

  ["slug", "code", "title", "summary"].forEach((key) =>
    expectString(key, value[key]),
  );

  if (!isDifficulty(value.difficulty)) {
    errors.push("difficulty: expected EASY, MEDIUM, or HARD");
  }
  if (!isPublicationStatus(value.publicationStatus)) {
    errors.push("publicationStatus: expected DRAFT or PUBLISHED");
  }

  if (!isRecord(value.chat)) {
    errors.push("chat: expected object");
  } else {
    expectString("chat.title", value.chat.title);
    expectArray("chat.entries", value.chat.entries);
    if (Array.isArray(value.chat.entries)) {
      value.chat.entries.forEach((entry, index) => {
        const path = `chat.entries[${index}]`;
        if (!isRecord(entry)) {
          errors.push(`${path}: expected object`);
          return;
        }
        if (entry.side !== "them" && entry.side !== "us") {
          errors.push(`${path}.side: expected "them" or "us"`);
        }
        expectString(`${path}.time`, entry.time);
        expectString(`${path}.text`, entry.text);
      });
    }
  }

  if (!isRecord(value.polaroid)) {
    errors.push("polaroid: expected object");
  } else {
    expectString("polaroid.frontLabel", value.polaroid.frontLabel);
    expectString("polaroid.claim", value.polaroid.claim);
    expectArray("polaroid.exif", value.polaroid.exif);
    if (Array.isArray(value.polaroid.exif)) {
      value.polaroid.exif.forEach((item, index) => {
        const path = `polaroid.exif[${index}]`;
        if (!isRecord(item)) {
          errors.push(`${path}: expected object`);
          return;
        }
        expectString(`${path}.label`, item.label);
        expectString(`${path}.value`, item.value);
      });
    }
    if (!hasStringKeys(value.polaroid.clue, ["id", "label", "detail"])) {
      errors.push("polaroid.clue: expected id, label, and detail strings");
    }
  }

  if (!isRecord(value.bank)) {
    errors.push("bank: expected object");
  } else {
    expectString("bank.internalNote", value.bank.internalNote);
    expectArray("bank.transfers", value.bank.transfers);
    if (Array.isArray(value.bank.transfers)) {
      value.bank.transfers.forEach((item, index) => {
        const path = `bank.transfers[${index}]`;
        if (!isRecord(item)) {
          errors.push(`${path}: expected object`);
          return;
        }
        expectString(`${path}.stage`, item.stage);
        if (typeof item.amount !== "number" || !Number.isFinite(item.amount)) {
          errors.push(`${path}.amount: expected finite number`);
        }
        if (item.hidden !== undefined && typeof item.hidden !== "boolean") {
          errors.push(`${path}.hidden: expected boolean`);
        }
      });
    }
    if (
      value.bank.internalNoteHidden !== undefined &&
      typeof value.bank.internalNoteHidden !== "boolean"
    ) {
      errors.push("bank.internalNoteHidden: expected boolean");
    }
    if (!hasStringKeys(value.bank.clue, ["id", "label", "detail"])) {
      errors.push("bank.clue: expected id, label, and detail strings");
    }
  }

  if (!isRecord(value.document)) {
    errors.push("document: expected object");
  } else {
    expectString("document.criminalRecord", value.document.criminalRecord);
    expectString("document.motive", value.document.motive);
    expectString("document.dnaResult", value.document.dnaResult);
    expectString(
      "document.preliminaryConclusion",
      value.document.preliminaryConclusion,
    );
    if (!hasStringKeys(value.document.clue, ["id", "label", "detail"])) {
      errors.push("document.clue: expected id, label, and detail strings");
    }
  }

  expectArray("hints", value.hints);
  if (Array.isArray(value.hints)) {
    if (value.hints.length !== 3) {
      errors.push("hints: expected exactly 3 strings");
    }
    value.hints.forEach((hint, index) =>
      expectString(`hints[${index}]`, hint),
    );
  }

  expectArray("questions", value.questions);
  if (Array.isArray(value.questions)) {
    if (value.questions.length !== 3) {
      errors.push("questions: expected exactly 3 items");
    }
    value.questions.forEach((question, index) => {
      const path = `questions[${index}]`;
      if (!isRecord(question)) {
        errors.push(`${path}: expected object`);
        return;
      }
      expectString(`${path}.prompt`, question.prompt);
      if (question.type !== "text" && question.type !== "choice") {
        errors.push(`${path}.type: expected "text" or "choice"`);
      }
      if (
        !Array.isArray(question.acceptedAnswers) ||
        !question.acceptedAnswers.every(isString)
      ) {
        errors.push(`${path}.acceptedAnswers: expected string array`);
      }
      if (
        question.type === "choice" &&
        (!Array.isArray(question.choices) ||
          !question.choices.every(isString))
      ) {
        errors.push(`${path}.choices: expected string array`);
      }
    });
  }

  if (!isRecord(value.report)) {
    errors.push("report: expected object");
  } else {
    expectString("report.summary", value.report.summary);
    expectArray("report.timeline", value.report.timeline);
    if (Array.isArray(value.report.timeline)) {
      if (
        value.report.timeline.length === 0 ||
        !value.report.timeline.every(isString)
      ) {
        errors.push("report.timeline: expected a non-empty string array");
      }
    }
  }

  return errors;
}

export function validateCase(value: unknown): value is CaseData {
  return getCaseValidationErrors(value).length === 0;
}

export function getDefaultCases(): CaseData[] {
  return [structuredClone(phantomCase)];
}

export function loadCases(): CaseData[] {
  if (typeof window === "undefined") return getDefaultCases();

  const raw = window.localStorage.getItem(CASE_STORE_KEY);
  if (!raw) return getDefaultCases();

  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(validateCase)
  ) {
    throw new Error("Dữ liệu vụ án trong localStorage không hợp lệ.");
  }

  return parsed;
}

export function saveCases(cases: CaseData[]) {
  if (
    !cases.every(validateCase)
  ) {
    throw new Error("Danh sách vụ án không hợp lệ.");
  }
  if (typeof window === "undefined") {
    throw new Error("Không thể lưu vụ án ngoài trình duyệt.");
  }

  const slugs = cases.map((item) => item.slug);
  if (new Set(slugs).size !== slugs.length) {
    throw new Error("Slug vụ án phải là duy nhất.");
  }

  window.localStorage.setItem(CASE_STORE_KEY, JSON.stringify(cases));
}

export function getCaseBySlug(slug: string): CaseData | undefined {
  return loadCases().find((item) => item.slug === slug);
}

export function exportCasesJson(cases = loadCases()) {
  if (!cases.every(validateCase)) {
    throw new Error("Không thể xuất dữ liệu vụ án không hợp lệ.");
  }
  return JSON.stringify(cases, null, 2);
}

export function importCasesJson(raw: string): CaseData[] {
  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    !parsed.every(validateCase)
  ) {
    throw new Error("JSON không đúng cấu trúc danh sách vụ án.");
  }
  saveCases(parsed);
  return parsed;
}

export function createBlankCase(): CaseData {
  return {
    slug: "vu-an-moi",
    code: "HS-2026/NEW-01",
    title: "Vụ án mới",
    difficulty: "MEDIUM",
    publicationStatus: "DRAFT",
    summary: "",
    chat: {
      title: "Nhóm tin nhắn",
      entries: [],
    },
    polaroid: {
      frontLabel: "Ảnh vật chứng",
      claim: "",
      exif: [],
      clue: { id: "photo", label: "Ảnh", detail: "" },
    },
    bank: {
      transfers: [],
      internalNote: "",
      internalNoteHidden: true,
      clue: { id: "bank", label: "Sao kê", detail: "" },
    },
    document: {
      criminalRecord: "",
      motive: "",
      dnaResult: "",
      preliminaryConclusion: "",
      clue: { id: "document", label: "Hồ sơ", detail: "" },
    },
    hints: ["", "", ""],
    questions: [
      { prompt: "", type: "text", acceptedAnswers: [] },
      { prompt: "", type: "choice", choices: [] },
      { prompt: "", type: "choice", choices: [] },
    ],
    report: {
      summary: "",
      timeline: [""],
    },
  };
}

export function cloneCaseData(caseData: CaseData): CaseData {
  const cloned = structuredClone(caseData);
  cloned.slug = `${cloned.slug}-ban-sao`;
  cloned.code = `${cloned.code}-COPY`;
  cloned.title = `${cloned.title} (Bản sao)`;
  cloned.publicationStatus = "DRAFT";
  return cloned;
}
