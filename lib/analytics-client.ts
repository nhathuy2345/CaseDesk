export type AnalyticsClientEvent =
  | { event: "visit"; sessionId: string }
  | { event: "case_play"; slug: string }
  | { event: "case_solved"; slug: string; rank: "S" | "A" | "B" | "C" };

type AnalyticsClientEventPayload =
  | { event: "visit" }
  | { event: "case_play"; slug: string }
  | { event: "case_solved"; slug: string; rank: "S" | "A" | "B" | "C" };

function getSessionId(): string {
  const key = "casedesk-analytics-session";
  try {
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const next = `visitor-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, next);
    return next;
  } catch {
    return `visitor-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export async function postAnalyticsEvent(
  event: AnalyticsClientEventPayload,
) {
  const payload =
    event.event === "visit"
      ? { event: "visit", sessionId: getSessionId() }
      : event;
  await fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
