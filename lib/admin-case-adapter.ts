import type { CaseData } from "@/data/case";
import type { AdminCase } from "./admin-case-schema";

export function adaptLegacyCaseToAdminCase(caseData: CaseData): AdminCase {
  const resolutionChoices = [
    ...(caseData.questions[1]?.choices ??
      caseData.questions[1]?.acceptedAnswers ??
      []),
  ];
  if (resolutionChoices.length < 2) {
    resolutionChoices.push("Chưa xác định");
  }
  const focalPoints: AdminCase["focalPoints"] = caseData.questions.map(
    (question, index) => ({
      id: `focal-${index + 1}`,
      order: index + 1,
      question: question.prompt,
      type: question.type,
      choices: question.choices,
      acceptedAnswers: question.acceptedAnswers ?? [],
      unlocksSectionId:
        index === 0
          ? "documents"
          : index === 1
            ? "cipher"
            : "board",
      hints: [
        caseData.hints[index] ?? "",
        caseData.hints[index] ?? "",
        caseData.hints[index] ?? "",
      ],
      solutionExplanation:
        caseData.report.timeline[index] ?? caseData.report.summary,
      status: index === 0 ? "ACTIVE" : "LOCKED",
    }),
  );

  return {
    id: caseData.slug,
    code: caseData.code,
    title: caseData.title,
    status:
      caseData.publicationStatus === "PUBLISHED"
        ? "PUBLISHED"
        : "DRAFT",
    stamp:
      caseData.publicationStatus === "PUBLISHED"
        ? "CONFIDENTIAL"
        : "CONFIDENTIAL",
    summary: caseData.summary,
    coverMeta: {
      accessLevel: "Điều tra viên",
      caseType: "Vụ án trinh thám",
      location: "Chưa cập nhật",
      date: "Chưa cập nhật",
    },
    difficulty: caseData.difficulty,
    estimatedMinutes: 45,
    focalPoints,
    verdict: {
      suspectId: caseData.suspects?.[0]?.id ?? "suspect-1",
      resolutionChoices,
      correctResolution: caseData.questions[1]?.acceptedAnswers?.[0] ?? "",
      evidenceId: caseData.document.clue.id,
    },
    crimeScene: {
      layout: "Sơ đồ hiện trường điều tra",
      hotspots: [
        {
          id: "hotspot-chat",
          label: "Nhóm liên lạc",
          description: caseData.chat.title,
          x: 20,
          y: 30,
          cluePieceId: "clue-chat",
        },
        {
          id: "hotspot-photo",
          label: "Tệp ảnh",
          description: caseData.polaroid.frontLabel,
          x: 72,
          y: 28,
          cluePieceId: caseData.polaroid.clue.id,
        },
        {
          id: "hotspot-ledger",
          label: "Dòng tiền",
          description: caseData.bank.clue.detail,
          x: 52,
          y: 72,
          cluePieceId: caseData.bank.clue.id,
        },
      ],
    },
    suspects: [
      {
        id: "suspect-1",
        name: "Môi giới / Đối tượng",
        role: "Người cam kết và nhận chuyển khoản",
        status: "Đang nghi vấn",
        testimony: caseData.chat.entries
          .filter((entry) => entry.side === "them")
          .map((entry, index) => ({
            id: `testimony-${index}`,
            time: entry.time,
            text: entry.text,
          })),
      },
      {
        id: "suspect-2",
        name: "Bà Lan",
        role: "Nạn nhân / Người yêu cầu đối chiếu",
        status: "Cần đối chiếu",
        testimony: caseData.chat.entries
          .filter((entry) => entry.side === "us")
          .map((entry, index) => ({
            id: `testimony-us-${index}`,
            time: entry.time,
            text: entry.text,
          })),
      },
    ],
    secretDocuments: {
      messages: caseData.chat.entries.map((entry, index) => ({
        id: `message-${index}`,
        sender: entry.side === "them" ? "Đối tượng" : "Bà Lan",
        time: entry.time,
        content: entry.text,
        blocked: index === caseData.chat.entries.length - 1,
      })),
      polaroid: {
        caption: caseData.polaroid.claim,
        exifData: caseData.polaroid.exif,
      },
      ledger: {
        rows: caseData.bank.transfers,
        internalNote: caseData.bank.internalNote,
        internalNoteHidden: caseData.bank.internalNoteHidden,
      },
    },
    cipherPuzzle: {
      type: "CAESAR",
      puzzleData: "DGI",
      answer: "ADN",
      rewardCluePieceId: caseData.document.clue.id,
      hints: [
        "Dịch ngược bảng chữ cái.",
        "Mỗi ký tự đã dịch sang phải 3 vị trí.",
        "Từ khóa là một xét nghiệm khoa học.",
      ],
    },
    cluePieces: [
      {
        id: "clue-chat",
        label: "Tin nhắn Zalo",
        sourceEvidenceId: "messages",
        content: caseData.chat.entries.map((entry) => entry.text).join(" "),
        icon: "chat",
        colorTag: "brass",
      },
      {
        id: caseData.polaroid.clue.id,
        label: caseData.polaroid.clue.label,
        sourceEvidenceId: "polaroid",
        content: caseData.polaroid.clue.detail,
        icon: "photo",
        colorTag: "brass",
      },
      {
        id: caseData.bank.clue.id,
        label: caseData.bank.clue.label,
        sourceEvidenceId: "ledger",
        content: caseData.bank.clue.detail,
        icon: "ledger",
        colorTag: "moss",
      },
      {
        id: caseData.document.clue.id,
        label: caseData.document.clue.label,
        sourceEvidenceId: "document",
        content: caseData.document.clue.detail,
        icon: "document",
        colorTag: "wax",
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

export function adaptAdminCaseToLegacyCase(adminCase: AdminCase): CaseData {
  const chatMessages = adminCase.secretDocuments.messages;
  const focalPoints = [...adminCase.focalPoints].sort(
    (a, b) => a.order - b.order,
  );
  const documentPiece =
    adminCase.cluePieces.find(
      (piece) => piece.id === adminCase.cipherPuzzle.rewardCluePieceId,
    ) ?? adminCase.cluePieces[0];
  const photoPiece =
    adminCase.cluePieces.find((piece) => piece.sourceEvidenceId === "polaroid") ??
    adminCase.cluePieces[0];
  const ledgerPiece =
    adminCase.cluePieces.find((piece) => piece.sourceEvidenceId === "ledger") ??
    adminCase.cluePieces[0];

  const interrogations = adminCase.suspects.flatMap((suspect) =>
    suspect.testimony
      .filter((entry) => entry.contradiction && entry.contradiction.trim().length > 0)
      .map((entry, idx) => ({
        clueId: adminCase.cluePieces[idx % adminCase.cluePieces.length]?.id ?? "clue-1",
        suspectId: suspect.id,
        reaction: entry.contradiction!.trim(),
      })),
  );

  return {
    slug: adminCase.id,
    code: adminCase.code,
    title: adminCase.title,
    difficulty: adminCase.difficulty,
    publicationStatus:
      adminCase.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    summary: adminCase.summary,
    interrogations: interrogations.length > 0 ? interrogations : undefined,
    chat: {
      title: adminCase.coverMeta.caseType,
      entries: chatMessages.map((message) => ({
        side: message.sender === "Bà Lan" ? "us" : "them",
        time: message.time,
        text: message.content,
      })),
    },
    polaroid: {
      frontLabel: adminCase.secretDocuments.polaroid.caption,
      claim: adminCase.secretDocuments.polaroid.caption,
      exif: adminCase.secretDocuments.polaroid.exifData,
      clue: {
        id: photoPiece.id,
        label: photoPiece.label,
        detail: photoPiece.content,
      },
    },
    bank: {
      transfers: adminCase.secretDocuments.ledger.rows,
      internalNote: adminCase.secretDocuments.ledger.internalNote,
      internalNoteHidden:
        adminCase.secretDocuments.ledger.internalNoteHidden,
      clue: {
        id: ledgerPiece.id,
        label: ledgerPiece.label,
        detail: ledgerPiece.content,
      },
    },
    document: {
      criminalRecord:
        adminCase.suspects[0]?.role ?? "Chưa cập nhật tiền án.",
      motive:
        focalPoints[1]?.solutionExplanation ?? "Chưa cập nhật động cơ.",
      dnaResult:
        focalPoints[2]?.solutionExplanation ??
        adminCase.cipherPuzzle.answer,
      preliminaryConclusion: adminCase.summary,
      clue: {
        id: documentPiece.id,
        label: documentPiece.label,
        detail: documentPiece.content,
      },
    },
    hints: focalPoints[0]?.hints ?? ["", "", ""],
    questions: focalPoints.map((point) => ({
      prompt: point.question,
      type: point.type,
      choices: point.choices,
      acceptedAnswers: point.acceptedAnswers,
    })),
    cipherPuzzle: {
      type: adminCase.cipherPuzzle.type,
      puzzleData: adminCase.cipherPuzzle.puzzleData,
      answer: adminCase.cipherPuzzle.answer,
      rewardCluePieceId: adminCase.cipherPuzzle.rewardCluePieceId,
      hints: adminCase.cipherPuzzle.hints,
    },
    crimeScene: {
      hotspots: adminCase.crimeScene.hotspots.map((hotspot) => {
        const piece =
          adminCase.cluePieces.find(
            (item) => item.id === hotspot.cluePieceId,
          ) ?? adminCase.cluePieces[0];
        return {
          id: hotspot.id,
          label: hotspot.label,
          description: hotspot.description,
          x: hotspot.x,
          y: hotspot.y,
          clue: {
            id: piece.id,
            label: piece.label,
            detail: piece.content,
          },
        };
      }),
    },
    suspects: adminCase.suspects.map((suspect) => ({
      id: suspect.id,
      name: suspect.name,
      role: suspect.role,
      status: suspect.status,
      testimony: suspect.testimony.map((entry) => ({
        id: entry.id,
        time: entry.time,
        text: entry.text,
      })),
    })),
    verdict: {
      suspectId: adminCase.verdict.suspectId,
      resolutionChoices: adminCase.verdict.resolutionChoices,
      correctResolution: adminCase.verdict.correctResolution,
      evidenceId: adminCase.verdict.evidenceId,
    },
    evidenceBoard: {
      links: adminCase.evidenceBoard.links
        .filter(
          (link) =>
            link.fromType === "CLUE" && link.toType === "CLUE",
        )
        .map((link) => ({
          id: link.id,
          fromId: link.fromId,
          toId: link.toId,
          valid: link.valid,
        })),
      hypotheses: adminCase.evidenceBoard.hypotheses.map((item) => ({
        id: item.id,
        text: item.text,
        confidence: item.confidence,
        author: item.author,
      })),
    },
    report: {
      summary: adminCase.summary,
      timeline: focalPoints.map(
        (point) => point.solutionExplanation,
      ),
    },
  };
}
