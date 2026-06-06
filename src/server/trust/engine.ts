import type { Decision, StoredTrustEvent, TrustBreakdown, TrustEventInput } from "../../shared/types";

const weights = {
  device: 0.35,
  behavior: 0.25,
  environment: 0.2,
  session: 0.2
} as const;

export function clampScore(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function decisionForScore(score: number): Decision {
  if (score > 0.85) return "ALLOW";
  if (score >= 0.6) return "SOFT_CHALLENGE";
  return "BLOCK";
}

export function baselineBreakdown(): TrustBreakdown {
  return {
    device: 0.88,
    behavior: 0.72,
    environment: 0.74,
    session: 0.86
  };
}

export function calculateTrustScore(breakdown: TrustBreakdown): number {
  const score =
    breakdown.device * weights.device +
    breakdown.behavior * weights.behavior +
    breakdown.environment * weights.environment +
    breakdown.session * weights.session;

  return Number(clampScore(score).toFixed(4));
}

export function applyTrustEvent(
  current: TrustBreakdown,
  event: TrustEventInput
): TrustBreakdown {
  const next = { ...current };
  const score = clampScore(event.score);
  const confidence = clampScore(event.confidence ?? 0.75);
  const smoothing = 0.35 + confidence * 0.35;

  if (event.type === "challenge") {
    next.device = blend(next.device, score, 0.25);
    next.session = blend(next.session, score, 0.35);
    return decay(next, 0.004);
  }

  next[event.type] = blend(next[event.type], score, smoothing);
  return decay(next, event.type === "session" ? 0.002 : 0.006);
}

export function summarizeEvents(events: StoredTrustEvent[]): TrustBreakdown {
  return events.reduce((breakdown, event) => applyTrustEvent(breakdown, event), baselineBreakdown());
}

function blend(oldValue: number, newValue: number, amount: number): number {
  return Number((oldValue * (1 - amount) + newValue * amount).toFixed(4));
}

function decay(breakdown: TrustBreakdown, amount: number): TrustBreakdown {
  return {
    device: clampScore(breakdown.device - amount),
    behavior: clampScore(breakdown.behavior - amount),
    environment: clampScore(breakdown.environment - amount),
    session: clampScore(breakdown.session - amount)
  };
}
