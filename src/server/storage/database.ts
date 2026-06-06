import Database from "better-sqlite3";
import { nanoid } from "nanoid";
import type { AuditLog, Decision, StoredTrustEvent, TrustBreakdown, TrustSnapshot } from "../../shared/types";
import { baselineBreakdown, calculateTrustScore, decisionForScore, summarizeEvents } from "../trust/engine";

export type CredentialRecord = {
  id: string;
  userId: string;
  credentialId: string;
  publicKey: string;
  counter: number;
  transports: string;
  createdAt: string;
};

export type UserRecord = {
  id: string;
  username: string;
  displayName: string;
  currentChallenge: string | null;
  createdAt: string;
};

export class AiasDatabase {
  private db: Database.Database;

  constructor(path = "aias.sqlite") {
    this.db = new Database(path);
    this.db.pragma("journal_mode = WAL");
    this.migrate();
  }

  createOrGetUser(username: string, displayName?: string): UserRecord {
    const existing = this.getUserByUsername(username);
    if (existing) return existing;

    const user: UserRecord = {
      id: nanoid(),
      username,
      displayName: displayName || username,
      currentChallenge: null,
      createdAt: new Date().toISOString()
    };

    this.db
      .prepare("insert into users (id, username, display_name, current_challenge, created_at) values (?, ?, ?, ?, ?)")
      .run(user.id, user.username, user.displayName, user.currentChallenge, user.createdAt);
    this.audit({ userId: user.id, action: "USER_CREATED", detail: `User ${username} enrolled into AIAS` });
    return user;
  }

  getUserByUsername(username: string): UserRecord | null {
    const row = this.db.prepare("select * from users where username = ?").get(username) as any;
    return row ? mapUser(row) : null;
  }

  getUserById(id: string): UserRecord | null {
    const row = this.db.prepare("select * from users where id = ?").get(id) as any;
    return row ? mapUser(row) : null;
  }

  setChallenge(userId: string, challenge: string): void {
    this.db.prepare("update users set current_challenge = ? where id = ?").run(challenge, userId);
  }

  addCredential(input: Omit<CredentialRecord, "id" | "createdAt">): CredentialRecord {
    const record: CredentialRecord = {
      id: nanoid(),
      createdAt: new Date().toISOString(),
      ...input
    };

    this.db
      .prepare(
        "insert into credentials (id, user_id, credential_id, public_key, counter, transports, created_at) values (?, ?, ?, ?, ?, ?, ?)"
      )
      .run(
        record.id,
        record.userId,
        record.credentialId,
        record.publicKey,
        record.counter,
        record.transports,
        record.createdAt
      );
    this.audit({ userId: record.userId, action: "CREDENTIAL_REGISTERED", detail: "Hardware-bound passkey credential stored" });
    return record;
  }

  getCredentialByCredentialId(credentialId: string): CredentialRecord | null {
    const row = this.db.prepare("select * from credentials where credential_id = ?").get(credentialId) as any;
    return row ? mapCredential(row) : null;
  }

  getCredentialsForUser(userId: string): CredentialRecord[] {
    const rows = this.db.prepare("select * from credentials where user_id = ? order by created_at desc").all(userId) as any[];
    return rows.map(mapCredential);
  }

  updateCredentialCounter(credentialId: string, counter: number): void {
    this.db.prepare("update credentials set counter = ? where credential_id = ?").run(counter, credentialId);
  }

  createSession(userId: string): TrustSnapshot {
    const id = nanoid();
    const breakdown = baselineBreakdown();
    const score = calculateTrustScore(breakdown);
    const decision = decisionForScore(score);
    const now = new Date().toISOString();
    this.db
      .prepare("insert into sessions (id, user_id, score, decision, breakdown, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?)")
      .run(id, userId, score, decision, JSON.stringify(breakdown), now, now);
    this.audit({ userId, sessionId: id, action: "SESSION_CREATED", decision, detail: "Passkey verified, continuous trust session opened" });
    return this.getTrustSnapshot(id)!;
  }

  addTrustEvent(event: Omit<StoredTrustEvent, "id" | "createdAt" | "decision" | "resultingScore">): StoredTrustEvent {
    const snapshot = this.getTrustSnapshot(event.sessionId);
    if (!snapshot) throw new Error("Session not found");

    const nextBreakdown = summarizeEvents([
      ...snapshot.events,
      {
        ...event,
        id: "pending",
        createdAt: new Date().toISOString(),
        decision: snapshot.decision,
        resultingScore: snapshot.score
      }
    ]);
    const resultingScore = calculateTrustScore(nextBreakdown);
    const decision = decisionForScore(resultingScore);
    const stored: StoredTrustEvent = {
      ...event,
      id: nanoid(),
      createdAt: new Date().toISOString(),
      decision,
      resultingScore
    };

    this.db
      .prepare(
        "insert into trust_events (id, session_id, type, label, score, confidence, metadata, decision, resulting_score, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .run(
        stored.id,
        stored.sessionId,
        stored.type,
        stored.label,
        stored.score,
        stored.confidence ?? null,
        JSON.stringify(stored.metadata ?? {}),
        stored.decision,
        stored.resultingScore,
        stored.createdAt
      );
    this.db
      .prepare("update sessions set score = ?, decision = ?, breakdown = ?, updated_at = ? where id = ?")
      .run(resultingScore, decision, JSON.stringify(nextBreakdown), stored.createdAt, stored.sessionId);
    this.audit({ userId: snapshot.userId, sessionId: stored.sessionId, action: "TRUST_EVENT", decision, detail: stored.label });
    return stored;
  }

  getTrustSnapshot(sessionId: string): TrustSnapshot | null {
    const row = this.db.prepare("select * from sessions where id = ?").get(sessionId) as any;
    if (!row) return null;
    const events = this.getTrustEvents(sessionId);
    return {
      sessionId: row.id,
      userId: row.user_id,
      score: row.score,
      decision: row.decision,
      breakdown: JSON.parse(row.breakdown) as TrustBreakdown,
      lastUpdated: row.updated_at,
      events
    };
  }

  getTrustEvents(sessionId: string): StoredTrustEvent[] {
    const rows = this.db.prepare("select * from trust_events where session_id = ? order by created_at asc").all(sessionId) as any[];
    return rows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      type: row.type,
      label: row.label,
      score: row.score,
      confidence: row.confidence ?? undefined,
      metadata: JSON.parse(row.metadata || "{}"),
      decision: row.decision,
      resultingScore: row.resulting_score,
      createdAt: row.created_at
    }));
  }

  audit(input: {
    userId?: string | null;
    sessionId?: string | null;
    action: string;
    decision?: Decision | null;
    detail: string;
  }): void {
    this.db
      .prepare("insert into audit_logs (id, user_id, session_id, action, decision, detail, created_at) values (?, ?, ?, ?, ?, ?, ?)")
      .run(
        nanoid(),
        input.userId ?? null,
        input.sessionId ?? null,
        input.action,
        input.decision ?? null,
        input.detail,
        new Date().toISOString()
      );
  }

  getAuditLogs(): AuditLog[] {
    const rows = this.db.prepare("select * from audit_logs order by created_at desc limit 100").all() as any[];
    return rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      sessionId: row.session_id,
      action: row.action,
      decision: row.decision,
      detail: row.detail,
      createdAt: row.created_at
    }));
  }

  close(): void {
    this.db.close();
  }

  private migrate(): void {
    this.db.exec(`
      create table if not exists users (
        id text primary key,
        username text unique not null,
        display_name text not null,
        current_challenge text,
        created_at text not null
      );
      create table if not exists credentials (
        id text primary key,
        user_id text not null,
        credential_id text unique not null,
        public_key text not null,
        counter integer not null,
        transports text not null,
        created_at text not null
      );
      create table if not exists sessions (
        id text primary key,
        user_id text not null,
        score real not null,
        decision text not null,
        breakdown text not null,
        created_at text not null,
        updated_at text not null
      );
      create table if not exists trust_events (
        id text primary key,
        session_id text not null,
        type text not null,
        label text not null,
        score real not null,
        confidence real,
        metadata text not null,
        decision text not null,
        resulting_score real not null,
        created_at text not null
      );
      create table if not exists audit_logs (
        id text primary key,
        user_id text,
        session_id text,
        action text not null,
        decision text,
        detail text not null,
        created_at text not null
      );
    `);
  }
}

function mapUser(row: any): UserRecord {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    currentChallenge: row.current_challenge,
    createdAt: row.created_at
  };
}

function mapCredential(row: any): CredentialRecord {
  return {
    id: row.id,
    userId: row.user_id,
    credentialId: row.credential_id,
    publicKey: row.public_key,
    counter: row.counter,
    transports: row.transports,
    createdAt: row.created_at
  };
}
