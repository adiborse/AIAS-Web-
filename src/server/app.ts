import cors from "cors";
import express from "express";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse
} from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  AuthenticatorDevice,
  RegistrationResponseJSON
} from "@simplewebauthn/server/script/deps";
import { z } from "zod";
import { scenarios } from "../shared/scenarios";
import { AiasDatabase } from "./storage/database";

const rpName = "AIAS Web MVP";
const rpID = "localhost";
const origin = process.env.AIAS_ORIGIN || "http://localhost:5173";

export function createApp(db = new AiasDatabase(process.env.AIAS_DB_PATH || "aias.sqlite")) {
  const app = express();
  app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/], credentials: true }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "AIAS Trust Fabric API" });
  });

  app.get("/api/scenarios", (_req, res) => {
    res.json({ scenarios });
  });

  app.post("/api/webauthn/register/options", async (req, res) => {
    const parsed = z.object({ username: z.string().min(2), displayName: z.string().optional() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "username is required" });

    const user = db.createOrGetUser(parsed.data.username.trim().toLowerCase(), parsed.data.displayName);
    const existingCredentials = db.getCredentialsForUser(user.id);
    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userID: new TextEncoder().encode(user.id),
      userName: user.username,
      userDisplayName: user.displayName,
      attestationType: "none",
      excludeCredentials: existingCredentials.map((credential) => ({
        id: credential.credentialId,
        type: "public-key",
        transports: JSON.parse(credential.transports)
      })),
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred"
      }
    });
    db.setChallenge(user.id, options.challenge);
    res.json({ options, user });
  });

  app.post("/api/webauthn/register/verify", async (req, res) => {
    const parsed = z
      .object({ username: z.string(), response: z.any() })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "username and response are required" });
    const user = db.getUserByUsername(parsed.data.username.trim().toLowerCase());
    if (!user?.currentChallenge) return res.status(404).json({ error: "registration challenge not found" });

    try {
      const verification = await verifyRegistrationResponse({
        response: parsed.data.response as RegistrationResponseJSON,
        expectedChallenge: user.currentChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID
      });

      if (!verification.verified || !verification.registrationInfo) {
        return res.status(400).json({ error: "passkey registration was not verified" });
      }

      const info = verification.registrationInfo;
      db.addCredential({
        userId: user.id,
        credentialId: info.credentialID,
        publicKey: Buffer.from(info.credentialPublicKey).toString("base64url"),
        counter: info.counter,
        transports: JSON.stringify((parsed.data.response as RegistrationResponseJSON).response.transports ?? [])
      });
      db.setChallenge(user.id, "");
      res.json({ verified: true, user });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "registration failed" });
    }
  });

  app.post("/api/webauthn/login/options", async (req, res) => {
    const parsed = z.object({ username: z.string().min(2) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "username is required" });
    const user = db.getUserByUsername(parsed.data.username.trim().toLowerCase());
    if (!user) return res.status(404).json({ error: "user not found" });
    const credentials = db.getCredentialsForUser(user.id);
    if (credentials.length === 0) return res.status(404).json({ error: "no passkey registered" });

    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: "preferred",
      allowCredentials: credentials.map((credential) => ({
        id: credential.credentialId,
        type: "public-key",
        transports: JSON.parse(credential.transports)
      }))
    });
    db.setChallenge(user.id, options.challenge);
    res.json({ options, user });
  });

  app.post("/api/webauthn/login/verify", async (req, res) => {
    const parsed = z.object({ username: z.string(), response: z.any() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "username and response are required" });
    const user = db.getUserByUsername(parsed.data.username.trim().toLowerCase());
    if (!user?.currentChallenge) return res.status(404).json({ error: "login challenge not found" });
    const credential = db.getCredentialByCredentialId((parsed.data.response as AuthenticationResponseJSON).id);
    if (!credential) return res.status(404).json({ error: "credential not found" });

    try {
      const authenticator: AuthenticatorDevice = {
        credentialID: credential.credentialId,
        credentialPublicKey: Buffer.from(credential.publicKey, "base64url"),
        counter: credential.counter,
        transports: JSON.parse(credential.transports)
      };
      const verification = await verifyAuthenticationResponse({
        response: parsed.data.response as AuthenticationResponseJSON,
        expectedChallenge: user.currentChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        authenticator
      });

      if (!verification.verified) return res.status(400).json({ error: "passkey login was not verified" });
      db.updateCredentialCounter(credential.credentialId, verification.authenticationInfo.newCounter);
      const session = db.createSession(user.id);
      db.addTrustEvent({
        sessionId: session.sessionId,
        type: "device",
        label: "Passkey cryptographic challenge verified",
        score: 0.96,
        confidence: 0.96,
        metadata: { rpID, origin }
      });
      res.json({ verified: true, session: db.getTrustSnapshot(session.sessionId), user });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "login failed" });
    }
  });

  app.post("/api/trust/events", (req, res) => {
    const parsed = z
      .object({
        sessionId: z.string(),
        type: z.enum(["device", "behavior", "environment", "session", "challenge"]),
        label: z.string(),
        score: z.number().min(0).max(1),
        confidence: z.number().min(0).max(1).optional(),
        metadata: z.record(z.unknown()).optional()
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid trust event" });

    try {
      const event = db.addTrustEvent(parsed.data);
      res.json({ event, session: db.getTrustSnapshot(parsed.data.sessionId) });
    } catch (error) {
      res.status(404).json({ error: error instanceof Error ? error.message : "session not found" });
    }
  });

  app.get("/api/trust/session/:sessionId", (req, res) => {
    const snapshot = db.getTrustSnapshot(req.params.sessionId);
    if (!snapshot) return res.status(404).json({ error: "session not found" });
    res.json(snapshot);
  });

  app.post("/api/challenge/verify", (req, res) => {
    const parsed = z.object({ sessionId: z.string(), answer: z.string().min(2) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "sessionId and answer are required" });
    const event = db.addTrustEvent({
      sessionId: parsed.data.sessionId,
      type: "challenge",
      label: "Soft challenge completed with local confirmation",
      score: 0.9,
      confidence: 0.82,
      metadata: { method: "demo-local-confirmation" }
    });
    res.json({ event, session: db.getTrustSnapshot(parsed.data.sessionId) });
  });

  app.get("/api/audit", (_req, res) => {
    res.json({ logs: db.getAuditLogs() });
  });

  return app;
}
