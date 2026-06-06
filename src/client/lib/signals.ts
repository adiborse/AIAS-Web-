import type { TrustEventInput } from "../../shared/types";

let lastKeyTime = 0;
let rhythmSamples: number[] = [];
let pointerSamples = 0;

export function captureKeyRhythm(): void {
  const now = performance.now();
  if (lastKeyTime > 0) rhythmSamples.push(Math.min(1200, now - lastKeyTime));
  rhythmSamples = rhythmSamples.slice(-12);
  lastKeyTime = now;
}

export function capturePointer(): void {
  pointerSamples += 1;
}

export function behaviorEvent(sessionId: string): TrustEventInput {
  const avg = rhythmSamples.length
    ? rhythmSamples.reduce((total, value) => total + value, 0) / rhythmSamples.length
    : 180;
  const rhythmScore = avg > 70 && avg < 650 ? 0.89 : 0.62;
  const pointerScore = pointerSamples > 6 ? 0.9 : 0.7;
  const score = Number(((rhythmScore + pointerScore) / 2).toFixed(2));

  return {
    sessionId,
    type: "behavior",
    label: "Browser interaction rhythm summarized locally",
    score,
    confidence: 0.72,
    metadata: {
      keyIntervals: rhythmSamples.length,
      pointerSamples,
      rawKeysStored: false
    }
  };
}

export function environmentEvent(sessionId: string): TrustEventInput {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const language = navigator.language;
  const platform = navigator.platform;
  const stableBrowserContext = Boolean(timezone && language);

  return {
    sessionId,
    type: "environment",
    label: "Coarse browser environment continuity checked",
    score: stableBrowserContext ? 0.88 : 0.62,
    confidence: 0.68,
    metadata: {
      timezone,
      language,
      platform,
      preciseLocationCollected: false
    }
  };
}

export function sessionHeartbeat(sessionId: string): TrustEventInput {
  return {
    sessionId,
    type: "session",
    label: "Session heartbeat maintained",
    score: document.visibilityState === "visible" ? 0.91 : 0.72,
    confidence: 0.76,
    metadata: {
      visibility: document.visibilityState
    }
  };
}
