import { describe, expect, it } from "vitest";
import { applyTrustEvent, baselineBreakdown, calculateTrustScore, decisionForScore } from "../src/server/trust/engine";

describe("AIAS trust engine", () => {
  it("calculates weighted trust score", () => {
    const score = calculateTrustScore({ device: 1, behavior: 0.8, environment: 0.7, session: 0.9 });
    expect(score).toBe(0.87);
  });

  it("uses AIAS decision thresholds", () => {
    expect(decisionForScore(0.86)).toBe("ALLOW");
    expect(decisionForScore(0.85)).toBe("SOFT_CHALLENGE");
    expect(decisionForScore(0.6)).toBe("SOFT_CHALLENGE");
    expect(decisionForScore(0.59)).toBe("BLOCK");
  });

  it("lowers trust after suspicious behavior and can recover", () => {
    const suspicious = applyTrustEvent(baselineBreakdown(), {
      sessionId: "s1",
      type: "behavior",
      label: "abrupt behavior shift",
      score: 0.2,
      confidence: 0.95
    });
    expect(suspicious.behavior).toBeLessThan(0.45);

    const recovered = applyTrustEvent(suspicious, {
      sessionId: "s1",
      type: "challenge",
      label: "local confirmation",
      score: 0.92,
      confidence: 0.8
    });
    expect(recovered.session).toBeGreaterThan(suspicious.session);
  });
});
