# AIAS Architecture

AIAS changes authentication from a one-time OTP event into continuous identity continuity.

## Layers

- **Device Trust Layer:** WebAuthn/passkeys bind authentication to a local authenticator. Private keys never leave the device.
- **Behavioral Intelligence Layer:** The browser summarizes rhythm and interaction consistency without storing raw keystrokes.
- **Environmental Intelligence Layer:** Coarse context such as language, timezone, and platform supports continuity checks.
- **Session Continuity Layer:** Session trust decays and recovers as events arrive.
- **AI Risk Analysis Engine:** The v1 engine is deterministic and weighted. It is intentionally replaceable by ML inference later.
- **Adaptive Decision Engine:** Scores above `0.85` allow silently, `0.60` to `0.85` trigger soft challenge, and below `0.60` blocks.

## Data Flow

1. User registers a passkey.
2. Server stores the public credential and challenge state in SQLite.
3. User signs in with a passkey instead of OTP.
4. A trust session starts with baseline device, behavior, environment, and session scores.
5. Live events update the trust breakdown.
6. The decision engine records an audit entry for every meaningful change.

## Scaling Path

The MVP uses one Express service and SQLite. A production architecture would split the system into edge trust collectors, regional trust coordinators, key-management services, audit pipelines, and model-serving infrastructure.
