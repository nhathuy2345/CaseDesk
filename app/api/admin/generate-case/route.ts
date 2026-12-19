import { NextResponse } from "next/server";
import { z } from "zod";
import {
  adminCaseSchema,
  getAdminCaseErrors,
  type AdminCase,
} from "@/lib/admin-case-schema";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  idea: z.string().trim().min(20).max(30000),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  suspectCount: z.number().int().min(1).max(6).optional(),
  focalCount: z.number().int().min(1).max(6).optional(),
  genre: z.string().trim().max(80).optional(),
  focusSection: z.enum(["ALL", "cipher", "suspects", "documents", "focal"]).optional(),
  currentCase: adminCaseSchema.optional(),
});

const adminCaseJsonSchema = z.toJSONSchema(adminCaseSchema);

function toGeminiSchema(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(toGeminiSchema);
  }
  if (typeof value !== "object" || value === null) return value;

  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  const prefixItems = source.prefixItems;

  for (const [key, child] of Object.entries(source)) {
    if (
      key === "$schema" ||
      key === "additionalProperties" ||
      key === "exclusiveMinimum" ||
      key === "prefixItems" ||
      (key === "items" && child === false)
    ) {
      continue;
    }
    result[key] = toGeminiSchema(child);
  }

  if (typeof source.exclusiveMinimum === "number") {
    result.minimum =
      source.type === "integer"
        ? source.exclusiveMinimum + 1
        : source.exclusiveMinimum;
  }
  if (Array.isArray(prefixItems) && prefixItems.length > 0) {
    result.items = toGeminiSchema(prefixItems[0]);
  }

  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractText(payload: unknown) {
  if (!isRecord(payload) || !Array.isArray(payload.candidates)) return null;
  const first = payload.candidates[0];
  if (!isRecord(first) || !isRecord(first.content)) return null;
  if (!Array.isArray(first.content.parts)) return null;
  const textPart = first.content.parts.find(
    (part) => isRecord(part) && typeof part.text === "string",
  );
  return isRecord(textPart) && typeof textPart.text === "string"
    ? textPart.text
    : null;
}

function buildPrompt(
  idea: string,
  difficulty?: "EASY" | "MEDIUM" | "HARD",
  suspectCount?: number,
  focalCount?: number,
  currentCase?: AdminCase,
  genre?: string,
  focusSection?: "ALL" | "cipher" | "suspects" | "documents" | "focal",
) {
  const constraints = [
    "Tạo một vụ án trinh thám tiếng Việt hoàn chỉnh.",
    "Không trả markdown hoặc giải thích ngoài JSON.",
    "Mọi id phải duy nhất; order focalPoints phải liên tục.",
    "unlocksSectionId chỉ được dùng một trong: overview, scene, testimony, documents, cipher, board.",
    "acceptedAnswers phải chứa đáp án đúng.",
    "Mỗi focalPoint phải có type là text hoặc choice.",
    "Nếu type=choice thì choices phải có ít nhất 2 phương án và acceptedAnswers nằm trong choices.",
    "verdict.suspectId phải trỏ tới suspect có thật.",
    "verdict.evidenceId phải trỏ tới cluePiece có thật.",
    "verdict.correctResolution phải nằm trong verdict.resolutionChoices.",
    "verdict.resolutionChoices phải có ít nhất 2 phương án.",
    "CrimeScene hotspots phải trỏ tới cluePiece có thật.",
    "Mỗi focalPoint phải có đúng 3 hints.",
    "Tất cả cluePieceId trong crimeScene và cipherPuzzle phải tồn tại trong cluePieces.",
  ];
  if (difficulty) constraints.push(`Độ khó: ${difficulty}.`);
  if (suspectCount) constraints.push(`Số nghi phạm: ${suspectCount}.`);
  if (focalCount) constraints.push(`Số trọng điểm: ${focalCount}.`);
  if (genre && genre !== "Tự do") constraints.push(`Thể loại bối cảnh: ${genre}.`);
  if (currentCase) {
    constraints.push(
      "Mở rộng hồ sơ hiện tại nhưng giữ nguyên id, code và acceptedAnswers.",
    );
    if (focusSection && focusSection !== "ALL") {
      constraints.push(
        `Tập trung nâng cấp/viết lại sâu sắc phần "${focusSection}" dựa trên hồ sơ hiện tại.`,
      );
    }
  }

  return [
    "Bạn là biên tập viên game trinh thám CaseDesk.",
    constraints.join("\n"),
    `Ý tưởng nguồn:\n${idea}`,
    currentCase
      ? `Hồ sơ hiện tại:\n${JSON.stringify(currentCase)}`
      : "",
  ].join("\n\n");
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Dịch vụ AI chưa được cấu hình." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request JSON không hợp lệ." },
      { status: 400 },
    );
  }

  const parsedRequest = requestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: "Ý tưởng hoặc cấu hình AI không hợp lệ." },
      { status: 400 },
    );
  }

  const prompt = buildPrompt(
    parsedRequest.data.idea,
    parsedRequest.data.difficulty,
    parsedRequest.data.suspectCount,
    parsedRequest.data.focalCount,
    parsedRequest.data.currentCase,
    parsedRequest.data.genre,
    parsedRequest.data.focusSection,
  );

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: "application/json",
            responseSchema: toGeminiSchema(adminCaseJsonSchema),
          },
        }),
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Gemini không xử lý được yêu cầu." },
        { status: 502 },
      );
    }

    const payload: unknown = await response.json();
    const text = extractText(payload);
    if (!text) {
      return NextResponse.json(
        { error: "Gemini không trả về dữ liệu JSON." },
        { status: 502 },
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(text.trim());
    } catch {
      return NextResponse.json(
        { error: "Gemini trả về JSON không parse được." },
        { status: 422 },
      );
    }

    const parsedCase = adminCaseSchema.safeParse(parsedJson);
    if (!parsedCase.success) {
      return NextResponse.json(
        {
          error: "JSON AI không đúng schema. Hãy tạo lại hoặc chỉnh sửa.",
          details: getAdminCaseErrors(parsedJson),
        },
        { status: 422 },
      );
    }

    return NextResponse.json({ case: parsedCase.data });
  } catch {
    return NextResponse.json(
      { error: "Không thể gọi dịch vụ AI." },
      { status: 502 },
    );
  }
}
