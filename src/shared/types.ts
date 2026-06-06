export type Decision = "ALLOW" | "SOFT_CHALLENGE" | "BLOCK";

export type TrustSignalType =
  | "device"
  | "behavior"
  | "environment"
  | "session"
  | "challenge";

export type TrustEventInput = {
  sessionId: string;
  type: TrustSignalType;
  label: string;
  score: number;
  confidence?: number;
  metadata?: Record<string, unknown>;
};

export type TrustBreakdown = {
  device: number;
  behavior: number;
  environment: number;
  session: number;
};

export type TrustSnapshot = {
  sessionId: string;
  userId: string;
  score: number;
  decision: Decision;
  breakdown: TrustBreakdown;
  lastUpdated: string;
  events: StoredTrustEvent[];
};

export type StoredTrustEvent = TrustEventInput & {
  id: string;
  createdAt: string;
  decision: Decision;
  resultingScore: number;
};

export type AuditLog = {
  id: string;
  createdAt: string;
  userId: string | null;
  sessionId: string | null;
  action: string;
  decision: Decision | null;
  detail: string;
};

export type Scenario = {
  id: string;
  name: string;
  description: string;
  events: Omit<TrustEventInput, "sessionId">[];
};
