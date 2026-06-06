import type { Scenario } from "./types";

export const scenarios: Scenario[] = [
  {
    id: "normal",
    name: "Normal trusted usage",
    description: "Steady behavior, same browser context, and consistent session activity.",
    events: [
      { type: "behavior", label: "Typing rhythm matches baseline", score: 0.91, confidence: 0.85 },
      { type: "environment", label: "Known timezone and language profile", score: 0.9, confidence: 0.8 },
      { type: "session", label: "Healthy continuous activity", score: 0.94, confidence: 0.9 }
    ]
  },
  {
    id: "phishing",
    name: "Phishing attempt",
    description: "Passkey origin binding resists OTP-style credential forwarding.",
    events: [
      { type: "device", label: "Origin-bound passkey proof rejected in phishing relay", score: 0.42, confidence: 0.95 },
      { type: "behavior", label: "Robotic field completion", score: 0.47, confidence: 0.82 },
      { type: "session", label: "High-risk login journey", score: 0.5, confidence: 0.88 }
    ]
  },
  {
    id: "replay",
    name: "Replay attempt",
    description: "A stale proof cannot be reused because every passkey challenge is unique.",
    events: [
      { type: "device", label: "Challenge replay detected", score: 0.25, confidence: 0.98 },
      { type: "session", label: "Nonce freshness failed", score: 0.34, confidence: 0.94 }
    ]
  },
  {
    id: "sim-swap",
    name: "SIM swap irrelevance",
    description: "Telecom takeover does not help because AIAS does not send SMS OTPs.",
    events: [
      { type: "device", label: "Registered passkey still required", score: 0.88, confidence: 0.88 },
      { type: "environment", label: "Phone-number channel ignored by trust engine", score: 0.9, confidence: 0.75 }
    ]
  },
  {
    id: "hijack",
    name: "Session hijack",
    description: "A session that was valid at login becomes suspicious during use.",
    events: [
      { type: "behavior", label: "Interaction pattern abruptly changed", score: 0.31, confidence: 0.9 },
      { type: "environment", label: "Impossible context shift", score: 0.38, confidence: 0.86 },
      { type: "session", label: "Token continuity risk", score: 0.29, confidence: 0.91 }
    ]
  },
  {
    id: "device-change",
    name: "New device recovery",
    description: "A legitimate device change lowers trust until recovery is completed.",
    events: [
      { type: "device", label: "Unknown authenticator", score: 0.52, confidence: 0.88 },
      { type: "environment", label: "Partial context match", score: 0.68, confidence: 0.72 },
      { type: "session", label: "Recovery path required", score: 0.58, confidence: 0.82 }
    ]
  }
];
