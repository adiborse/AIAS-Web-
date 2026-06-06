# Adaptive Invisible Authentication System

AIAS is a runnable web MVP for replacing OTP-style authentication with continuous identity trust. It demonstrates passkey-based device trust, behavioral and environmental summaries, rolling session scoring, adaptive decisions, attack simulation, and audit trails.

## Run It

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

Passkeys are domain-bound, so use `localhost`, not `127.0.0.1`. The app redirects `127.0.0.1` to `localhost` to avoid WebAuthn's invalid-domain error.

The API runs on `http://127.0.0.1:8787`, and the Vite frontend proxies `/api` calls to it.

## Demo Flow

1. Click **Register Passkey** and approve the browser passkey prompt.
2. Click **Sign In** to authenticate without an OTP.
3. Click **Send Live Signals** to send privacy-preserving behavior and environment summaries.
4. Run attack scenarios such as phishing, replay, session hijack, or device change.
5. Watch the decision change between `ALLOW`, `SOFT_CHALLENGE`, and `BLOCK`.
6. Complete the local soft challenge when trust is uncertain.
7. Review the audit table for why each decision happened.

## What Is Real

- Real browser WebAuthn/passkey ceremony through SimpleWebAuthn where the browser and OS support it.
- SQLite persistence for users, credentials, sessions, trust events, and audit logs.
- Deterministic AIAS trust engine with clear thresholds.

## What Is Simulated

- Behavioral biometrics are summarized from simple local keyboard/pointer signals.
- Environmental intelligence uses coarse browser metadata, not GPS or invasive sensors.
- HSM, CipherTrust, federated learning, and differential privacy are represented as integration-ready architecture patterns, not vendor integrations.

## Tests

```bash
npm test
npm run build
```

The tests cover scoring thresholds, trust decay/recovery, registration option creation, and suspicious session blocking.
