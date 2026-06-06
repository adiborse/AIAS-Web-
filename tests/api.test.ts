import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/server/app";
import { AiasDatabase } from "../src/server/storage/database";

describe("AIAS API", () => {
  it("creates registration options and stores a challenge", async () => {
    const db = new AiasDatabase(":memory:");
    const app = createApp(db);

    const response = await request(app)
      .post("/api/webauthn/register/options")
      .send({ username: "demo@aias.local", displayName: "Demo" })
      .expect(200);

    expect(response.body.options.challenge).toBeTruthy();
    expect(response.body.user.username).toBe("demo@aias.local");
    db.close();
  });

  it("updates trust and blocks a suspicious session", async () => {
    const db = new AiasDatabase(":memory:");
    const user = db.createOrGetUser("risk@aias.local", "Risk User");
    const session = db.createSession(user.id);
    const app = createApp(db);

    const response = await request(app)
      .post("/api/trust/events")
      .send({
        sessionId: session.sessionId,
        type: "device",
        label: "credential replay detected",
        score: 0.05,
        confidence: 1
      })
      .expect(200);

    expect(response.body.session.score).toBeLessThan(0.6);
    expect(response.body.session.decision).toBe("BLOCK");
    db.close();
  });
});
