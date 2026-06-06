import type { AuditLog, StoredTrustEvent, TrustEventInput, TrustSnapshot } from "../../shared/types";
import type { Scenario } from "../../shared/types";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {})
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed: ${response.status}`);
  return payload as T;
}

export const api = {
  registerOptions: (username: string, displayName: string) =>
    request<any>("/api/webauthn/register/options", {
      method: "POST",
      body: JSON.stringify({ username, displayName })
    }),
  verifyRegister: (username: string, response: unknown) =>
    request<any>("/api/webauthn/register/verify", {
      method: "POST",
      body: JSON.stringify({ username, response })
    }),
  loginOptions: (username: string) =>
    request<any>("/api/webauthn/login/options", {
      method: "POST",
      body: JSON.stringify({ username })
    }),
  verifyLogin: (username: string, response: unknown) =>
    request<{ verified: boolean; session: TrustSnapshot }>("/api/webauthn/login/verify", {
      method: "POST",
      body: JSON.stringify({ username, response })
    }),
  addTrustEvent: (event: TrustEventInput) =>
    request<{ event: StoredTrustEvent; session: TrustSnapshot }>("/api/trust/events", {
      method: "POST",
      body: JSON.stringify(event)
    }),
  getSession: (sessionId: string) => request<TrustSnapshot>(`/api/trust/session/${sessionId}`),
  challenge: (sessionId: string, answer: string) =>
    request<{ event: StoredTrustEvent; session: TrustSnapshot }>("/api/challenge/verify", {
      method: "POST",
      body: JSON.stringify({ sessionId, answer })
    }),
  scenarios: () => request<{ scenarios: Scenario[] }>("/api/scenarios"),
  audit: () => request<{ logs: AuditLog[] }>("/api/audit")
};
