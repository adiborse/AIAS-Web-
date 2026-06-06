# Reference Mapping

This project keeps the provided research direction visible in the runnable MVP.

## OTP Problem Mapping

- **SIM swapping:** Removed from the happy path because no SMS OTP is used.
- **Phishing:** Reduced by passkey origin binding.
- **Replay:** Reduced by challenge freshness.
- **Session hijacking:** Mitigated through continuous trust events and decision updates.
- **User friction:** Normal sessions proceed silently.
- **Infrastructure cost:** Local/browser summaries replace repeated OTP delivery.

## Thales payShield 10K Alignment

payShield 10K emphasizes tamper-resistant cryptographic processing, secure payment credentials, tokenization, auditability, and high-scale key operations. AIAS mirrors this through device-bound public-key credentials, audit logs, and an architecture-ready HSM integration point for production key protection.

## Thales CipherTrust CDSP Alignment

CipherTrust focuses on centralized key management, data discovery, encryption, tokenization, masking, and policy control. AIAS follows that direction by minimizing sensitive stored data, storing trust summaries instead of raw biometric material, and documenting future encrypted-field and centralized-key controls.

## Thales TCT MFA for CSfC Alignment

CSfC-style MFA emphasizes layered assurance. AIAS uses layered signals: device cryptography, behavior, environment, and session continuity. Soft challenge is reserved for uncertain trust instead of every login.

## Entrust Partner/PKI Direction

Entrust materials emphasize trusted identities, PKI, partner ecosystems, and secure outcomes. AIAS aligns with that direction through public-key authentication, extensible interfaces, and clear auditability.
