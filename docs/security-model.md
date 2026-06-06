# Security Model

AIAS is a research MVP, not a certified production authentication product.

## Security Properties

- **Phishing resistance:** Passkeys use origin-bound challenge-response instead of user-entered OTPs.
- **Replay resistance:** WebAuthn challenges are unique and short-lived.
- **SIM swap resistance:** The demo never uses SMS or telecom OTP channels.
- **Session protection:** Trust continues after login, so a hijacked session can degrade to challenge or block.
- **Reduced MFA fatigue:** Low-risk sessions continue silently.

## Privacy Defaults

- Store derived feature summaries and scores.
- Do not store raw keystrokes.
- Do not collect exact GPS.
- Keep metadata coarse and visible in event payloads.

## Open Research Challenges

- Behavioral drift over time.
- Accessibility for users with inconsistent motor behavior.
- Secure new-device recovery.
- Adversarial AI that mimics user interaction.
- Regulatory acceptance for continuous authentication.

## Production Hardening

A real deployment would add HSM-backed root keys, secret rotation, attestation policy, encrypted database fields, rate limiting, audit retention controls, model governance, and privacy impact assessments.
