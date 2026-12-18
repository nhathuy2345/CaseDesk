"use client";

import type { VerdictQuestion } from "@/data/case";

export default function FocalProgressBar({
  questions,
  currentStep,
  solved,
}: {
  questions: VerdictQuestion[];
  currentStep: number;
  solved: boolean;
}) {
  return (
    <section className="focal-progress" aria-label="Tiến độ trọng điểm">
      <div className="focal-progress-title">
        <span>Trọng điểm điều tra</span>
        <strong>{solved ? questions.length : currentStep}/{questions.length}</strong>
      </div>
      <div className="focal-progress-track">
        {questions.map((question, index) => {
          const complete = solved || index < currentStep;
          const active = !solved && index === currentStep;
          return (
            <div
              key={question.prompt}
              className={`focal-point ${complete ? "is-complete" : ""} ${active ? "is-active" : ""}`}
            >
              <span>{complete ? "✓" : String(index + 1).padStart(2, "0")}</span>
              <small>{index === 0 ? "Tài chính" : index === 1 ? "Động cơ" : "Khoa học"}</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}
