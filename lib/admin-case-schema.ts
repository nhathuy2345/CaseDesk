import { z } from "zod";

export const caseStatusSchema = z.enum([
  "DRAFT",
  "IN_RESEARCH",
  "PUBLISHED",
]);

export const focalPointSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().positive(),
  question: z.string().min(1),
  type: z.enum(["text", "choice"]).default("text"),
  choices: z.array(z.string().min(1)).optional(),
  acceptedAnswers: z.array(z.string().min(1)).min(1),
  unlocksSectionId: z.enum([
    "overview",
    "scene",
    "testimony",
    "documents",
    "cipher",
    "board",
  ]),
  hints: z.tuple([
    z.string().min(1),
    z.string().min(1),
    z.string().min(1),
  ]),
  solutionExplanation: z.string().min(1),
  status: z.enum(["LOCKED", "ACTIVE", "SOLVED", "VIEWED_SOLUTION"]),
});

export const verdictSchema = z
  .object({
    suspectId: z.string(),
    resolutionChoices: z.array(z.string()).default([]),
    correctResolution: z.string(),
    evidenceId: z.string(),
  })
  .default({
    suspectId: "",
    resolutionChoices: [],
    correctResolution: "",
    evidenceId: "",
  });

export const crimeSceneSchema = z.object({
  layout: z.string().min(1),
  hotspots: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().min(1),
      description: z.string().min(1),
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
      cluePieceId: z.string().min(1),
    }),
  ),
});

export const suspectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  status: z.enum(["Đang nghi vấn", "Cần đối chiếu", "Đã loại trừ"]),
  testimony: z.array(
    z.object({
      id: z.string().min(1),
      time: z.string().min(1),
      text: z.string().min(1),
      contradiction: z.string().optional(),
    }),
  ),
});

export const secretDocumentsSchema = z.object({
  messages: z.array(
    z.object({
      id: z.string().min(1),
      sender: z.string().min(1),
      time: z.string().min(1),
      content: z.string().min(1),
      blocked: z.boolean().optional(),
    }),
  ),
  polaroid: z.object({
    caption: z.string().min(1),
    exifData: z.array(
      z.object({
        label: z.string().min(1),
        value: z.string().min(1),
      }),
    ),
    imageUrl: z.string().optional(),
  }),
  ledger: z.object({
    rows: z.array(
      z.object({
        stage: z.string().min(1),
        amount: z.number().finite().nonnegative(),
        hidden: z.boolean().optional(),
      }),
    ),
    internalNote: z.string().min(1),
    internalNoteHidden: z.boolean().optional(),
  }),
});

export const cipherPuzzleSchema = z.object({
  type: z.enum(["IMAGE_PIECES", "CAESAR", "NUMBER_LOCK"]),
  puzzleData: z.string().min(1),
  answer: z.string().min(1),
  rewardCluePieceId: z.string().min(1),
  hints: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
});

export const cluePieceSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  sourceEvidenceId: z.string().min(1),
  content: z.string().min(1),
  icon: z.string().min(1),
  colorTag: z.string().min(1),
});

export const evidenceBoardSchema = z.object({
  links: z.array(
    z.object({
      id: z.string().min(1),
      fromType: z.enum(["CLUE", "SUSPECT", "HYPOTHESIS"]),
      fromId: z.string().min(1),
      toType: z.enum(["CLUE", "SUSPECT", "HYPOTHESIS"]),
      toId: z.string().min(1),
      valid: z.boolean(),
    }),
  ),
  hypotheses: z.array(
    z.object({
      id: z.string().min(1),
      text: z.string().min(1),
      confidence: z.enum(["Cần đối chiếu", "Có khả năng cao", "Chưa chắc chắn"]),
      author: z.string().min(1),
    }),
  ),
});

export const adminCaseSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    title: z.string().min(1),
    status: caseStatusSchema,
    stamp: z.enum(["CONFIDENTIAL", "RESOLVED"]),
    summary: z.string().min(1),
    coverMeta: z.object({
      accessLevel: z.string().min(1),
      caseType: z.string().min(1),
      location: z.string().min(1),
      date: z.string().min(1),
    }),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
    estimatedMinutes: z.number().int().positive(),
    focalPoints: z.array(focalPointSchema).min(1),
    verdict: verdictSchema,
    crimeScene: crimeSceneSchema,
    suspects: z.array(suspectSchema).min(1),
    secretDocuments: secretDocumentsSchema,
    cipherPuzzle: cipherPuzzleSchema,
    cluePieces: z.array(cluePieceSchema).min(1),
    evidenceBoard: evidenceBoardSchema,
    coop: z.object({
      maxPlayers: z.number().int().min(2).max(8),
      shareCluesByDefault: z.boolean(),
    }),
    deletedAt: z.string().optional(),
  })
  .superRefine((caseData, ctx) => {
    const clueIds = new Set(caseData.cluePieces.map((piece) => piece.id));
    const suspectIds = new Set(caseData.suspects.map((suspect) => suspect.id));
    const sectionIds = new Set([
      "overview",
      "scene",
      "testimony",
      "documents",
      "cipher",
      "board",
    ]);

    caseData.focalPoints.forEach((point, index) => {
      if (!sectionIds.has(point.unlocksSectionId)) {
        ctx.addIssue({
          code: "custom",
          path: ["focalPoints", index, "unlocksSectionId"],
          message: "unlocksSectionId không tồn tại",
        });

      }
      if (point.order !== index + 1) {
        ctx.addIssue({
          code: "custom",
          path: ["focalPoints", index, "order"],
          message: "order phải liên tục từ 1",
        });
      }
      if (point.type === "choice") {
        if (!point.choices || point.choices.length < 2) {
          ctx.addIssue({
            code: "custom",
            path: ["focalPoints", index, "choices"],
            message: "Câu hỏi choice cần ít nhất 2 phương án",
          });
        } else if (
          point.acceptedAnswers.some(
            (answer) => !point.choices!.includes(answer),
          )
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["focalPoints", index, "acceptedAnswers"],
            message: "Đáp án chấp nhận phải nằm trong choices",
          });
        }
      }
    });

    if (
      caseData.verdict.suspectId &&
      !suspectIds.has(caseData.verdict.suspectId)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["verdict", "suspectId"],
        message: "suspectId không tồn tại",
      });
    }
    if (
      caseData.verdict.evidenceId &&
      !clueIds.has(caseData.verdict.evidenceId)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["verdict", "evidenceId"],
        message: "evidenceId không tồn tại",
      });
    }
    if (
      caseData.verdict.correctResolution &&
      !caseData.verdict.resolutionChoices.includes(
        caseData.verdict.correctResolution,
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["verdict", "correctResolution"],
        message: "correctResolution phải nằm trong resolutionChoices",
      });
    }
    if (
      caseData.verdict.resolutionChoices.length > 0 &&
      caseData.verdict.resolutionChoices.length < 2
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["verdict", "resolutionChoices"],
        message: "resolutionChoices cần ít nhất 2 phương án",
      });
    }

    caseData.crimeScene.hotspots.forEach((hotspot, index) => {
      if (!clueIds.has(hotspot.cluePieceId)) {
        ctx.addIssue({
          code: "custom",
          path: ["crimeScene", "hotspots", index, "cluePieceId"],
          message: "cluePieceId không tồn tại",
        });
      }
    });

    if (!clueIds.has(caseData.cipherPuzzle.rewardCluePieceId)) {
      ctx.addIssue({
        code: "custom",
        path: ["cipherPuzzle", "rewardCluePieceId"],
        message: "rewardCluePieceId không tồn tại",
      });
    }

    caseData.evidenceBoard.links.forEach((link, index) => {
      const validFrom =
        link.fromType === "CLUE"
          ? clueIds.has(link.fromId)
          : link.fromType === "SUSPECT"
            ? suspectIds.has(link.fromId)
            : true;
      const validTo =
        link.toType === "CLUE"
          ? clueIds.has(link.toId)
          : link.toType === "SUSPECT"
            ? suspectIds.has(link.toId)
            : true;
      if (!validFrom || !validTo) {
        ctx.addIssue({
          code: "custom",
          path: ["evidenceBoard", "links", index],
          message: "Liên kết bảng điều tra trỏ tới thực thể không tồn tại",
        });
      }
    });
  });

export type AdminCase = z.infer<typeof adminCaseSchema>;

export function validateAdminCase(value: unknown): value is AdminCase {
  return adminCaseSchema.safeParse(value).success;
}

export function getAdminCaseErrors(value: unknown): string[] {
  const result = adminCaseSchema.safeParse(value);
  if (result.success) return [];
  return result.error.issues.map(
    (issue) => `${issue.path.join(".")}: ${issue.message}`,
  );
}

export function createBlankAdminCase(): AdminCase {
  return {
    id: "vu-an-moi",
    code: "HS-2026/NEW-01",
    title: "Vụ án mới",
    status: "DRAFT",
    stamp: "CONFIDENTIAL",
    summary: "",
    coverMeta: {
      accessLevel: "Điều tra viên",
      caseType: "Chưa phân loại",
      location: "Chưa cập nhật",
      date: "Chưa cập nhật",
    },
    difficulty: "MEDIUM",
    estimatedMinutes: 30,
    focalPoints: [
      {
        id: "focal-1",
        order: 1,
        question: "",
        type: "text",
        acceptedAnswers: [""],
        unlocksSectionId: "documents",
        hints: ["", "", ""],
        solutionExplanation: "",
        status: "ACTIVE",
      },
    ],
    verdict: {
      suspectId: "suspect-1",
      resolutionChoices: ["Lừa đảo chiếm đoạt tài sản"],
      correctResolution: "Lừa đảo chiếm đoạt tài sản",
      evidenceId: "clue-1",
    },
    crimeScene: {
      layout: "Sơ đồ hiện trường",
      hotspots: [],
    },
    suspects: [
      {
        id: "suspect-1",
        name: "Nghi phạm 1",
        role: "Chưa cập nhật",
        status: "Đang nghi vấn",
        testimony: [],
      },
    ],
    secretDocuments: {
      messages: [],
      polaroid: {
        caption: "",
        exifData: [],
      },
      ledger: {
        rows: [],
        internalNote: "",
        internalNoteHidden: true,
      },
    },
    cipherPuzzle: {
      type: "CAESAR",
      puzzleData: "DGI",
      answer: "ADN",
      rewardCluePieceId: "clue-1",
      hints: ["", "", ""],
    },
    cluePieces: [
      {
        id: "clue-1",
        label: "Mảnh ghép mới",
        sourceEvidenceId: "document",
        content: "",
        icon: "document",
        colorTag: "brass",
      },
    ],
    evidenceBoard: {
      links: [],
      hypotheses: [],
    },
    coop: {
      maxPlayers: 4,
      shareCluesByDefault: true,
    },
  };
}
