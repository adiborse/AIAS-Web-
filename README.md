# SecureBank AIAS Web MVP

SecureBank AIAS is a full-stack web MVP that demonstrates a real-world banking flow powered by the **Adaptive Invisible Authentication System (AIAS)**.

Instead of showing AIAS as a technical dashboard first, the app behaves like a banking product:

1. A customer lands on a SecureBank home page.
2. The customer creates or uses a passkey.
3. The customer signs in without OTP.
4. The customer reaches a banking dashboard with balances, transactions, and common actions.
5. AIAS runs silently in the background and updates the session risk decision.
6. High-risk situations trigger a soft challenge or block.

## Project Purpose

Traditional OTP authentication is vulnerable to SIM swapping, phishing, replay attacks, telecom dependency, user friction, and session hijacking. This project demonstrates an OTP-less alternative using:

- Passkey/WebAuthn device trust
- Continuous trust scoring
- Behavior and environment summaries
- Session continuity checks
- Adaptive decisions: `ALLOW`, `SOFT_CHALLENGE`, `BLOCK`
- Audit logging for security decisions

This is a research/demo MVP, not a production banking system.

## Tech Stack

- Frontend: React, Vite, TypeScript
- Backend: Node.js, Express, TypeScript
- Authentication: WebAuthn/passkeys with SimpleWebAuthn
- Database: SQLite with `better-sqlite3`
- Testing: Vitest, Supertest
- Icons/UI: Lucide React

## How To Run Locally

Install dependencies:

```bash
npm install
```

Start the frontend and backend together:

```bash
npm run dev
```

Open the app:

```text
http://localhost:5173
```

The API runs at:

```text
http://127.0.0.1:8787
```

Important: use `localhost`, not `127.0.0.1`, when opening the frontend. WebAuthn/passkeys are domain-bound, and the relying party is configured for `localhost`. The app includes a redirect guard, but using the correct URL avoids browser passkey errors.

## How To Use The App

1. Open `http://localhost:5173`.
2. On the SecureBank home page, keep the default demo user or enter your own name/email.
3. Click `Create passkey`.
4. Approve the browser or Windows passkey prompt.
5. Click `Sign in with passkey`.
6. After sign-in, you will enter the banking dashboard.
7. Try actions such as:
   - Transfer
   - Pay bill
   - Manage card
   - Add device
8. Watch the security status update in the dashboard.
9. Open the `Security` tab to inspect:
   - Trust signals
   - Recent risk decisions
   - Attack/risk simulations
   - Audit trail
10. If the session enters `SOFT_CHALLENGE`, enter a confirmation phrase and click `Continue`.

## Main User Flow

```text
Home Page
  -> Create Passkey
  -> Sign In With Passkey
  -> Banking Dashboard
  -> Protected Banking Action
  -> AIAS Trust Decision
  -> Allow / Soft Challenge / Block
  -> Security Center and Audit Trail
```

## Folder Structure

```text
.
├── docs/
│   ├── architecture.md          # AIAS architecture and data flow
│   ├── reference-mapping.md     # Mapping to security/reference research
│   └── security-model.md        # Real vs simulated security behavior
├── src/
│   ├── client/
│   │   ├── App.tsx              # SecureBank UI and user flow
│   │   ├── main.tsx             # React entrypoint and localhost guard
│   │   ├── styles.css           # Banking-style responsive UI
│   │   └── lib/
│   │       ├── api.ts           # Frontend API client
│   │       └── signals.ts       # Local behavior/environment signal summaries
│   ├── server/
│   │   ├── app.ts               # Express app and API routes
│   │   ├── index.ts             # API server entrypoint
│   │   ├── storage/
│   │   │   └── database.ts      # SQLite tables and data access
│   │   └── trust/
│   │       └── engine.ts        # AIAS scoring and decision logic
│   └── shared/
│       ├── scenarios.ts         # Risk simulation scenarios
│       └── types.ts             # Shared TypeScript types
├── tests/
│   ├── api.test.ts              # API integration tests
│   └── trust-engine.test.ts     # Trust scoring unit tests
├── index.html                   # Vite HTML entry
├── package.json                 # Scripts and dependencies
├── start-dev.ps1                # Windows helper to start the dev server
├── tsconfig.json                # TypeScript config
└── vite.config.ts               # Vite config and API proxy
```

## API Endpoints

### WebAuthn / Passkeys

- `POST /api/webauthn/register/options`
- `POST /api/webauthn/register/verify`
- `POST /api/webauthn/login/options`
- `POST /api/webauthn/login/verify`

### Trust And Session

- `POST /api/trust/events`
- `GET /api/trust/session/:sessionId`
- `POST /api/challenge/verify`

### Demo And Audit

- `GET /api/scenarios`
- `GET /api/audit`
- `GET /api/health`

## NPM Scripts

```bash
npm run dev
```

Runs the backend and frontend together.

```bash
npm run server
```

Runs only the Express API server.

```bash
npm run client
```

Runs only the Vite frontend.

```bash
npm test
```

Runs all unit and integration tests.

```bash
npm run build
```

Runs TypeScript checks and builds the frontend.

## What Is Real

- Real browser WebAuthn/passkey ceremony where the OS/browser supports it
- SQLite persistence for users, credentials, sessions, trust events, and audit logs
- Deterministic continuous trust scoring
- Risk-based decisions and soft challenge behavior

## What Is Simulated

- Banking balances and transactions are demo data.
- Behavioral biometrics are simple local summaries, not a trained production model.
- Environment intelligence uses coarse browser metadata, not precise location.
- HSM, CipherTrust, federated learning, and differential privacy are architecture-ready concepts, not active vendor integrations.

## Testing

Run:

```bash
npm test
npm run build
```

Current test coverage includes:

- Weighted trust score calculation
- Decision thresholds
- Trust decay and recovery
- Registration option creation
- Suspicious session blocking

## Troubleshooting

### `127.0.0.1 is an invalid domain`

Open:

```text
http://localhost:5173
```

Do not open:

```text
http://127.0.0.1:5173
```

Passkeys are tied to a specific domain/origin.

### Passkey prompt does not appear

Try:

- Using Chrome or Edge
- Opening the app on `localhost`
- Hard refreshing with `Ctrl + Shift + R`
- Creating a passkey first before signing in

### Reset demo data

Stop the dev server and delete the local SQLite files:

```text
aias.sqlite
aias.sqlite-shm
aias.sqlite-wal
```

These files are ignored by git.

## Documentation

More details are available in:

- `docs/architecture.md`
- `docs/security-model.md`
- `docs/reference-mapping.md`

## Repository

GitHub:

```text
https://github.com/adiborse/AIAS-Web-.git
```
