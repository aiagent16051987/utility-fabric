# Security policy
## Reporting
Do not publish exploitable vulnerabilities in public issues. Use GitHub's private security advisory reporting flow when enabled.
## Current boundaries
- API v1 rejects network-enabled modules.
- Permission names are allow-listed and host policy is deny-by-default.
- The registry stores metadata; the demo does not dynamically execute third-party module source.
- The demo does not request wallet credentials or wallet connection.
## Known limitations
Dependencies are pinned in package-lock.json and CI runs npm audit at high severity. This early foundation has not undergone independent penetration testing, an independent supply-chain audit, or formal threat-model review. An npm audit pass is not proof that dependencies are risk-free. Registry status is metadata, not cryptographic attestation. Do not use it to authorize high-risk operations.