# Pi ecosystem integration plan

Utility Fabric currently has a browser-based demonstration and a host SDK boundary. It does **not** currently implement Pi authentication, Pi payments, Pi Browser-specific capability detection, or a Pi Mainnet listing.

## Integration prerequisites
A real Pi integration requires:
- An application registered in the Pi Developer Portal and its approved app configuration.
- The current official Pi SDK and its supported initialization/authentication flow.
- A trusted backend for server-side verification of authentication and any payment completion.
- Secret management outside browser bundles.
- Explicit user consent, privacy disclosures, and least-privilege handling of returned user data.
- Testing in supported Pi Browser environments, including denial, cancellation, expired-session, and network-failure cases.

## Planned adapter boundary
The core SDK must remain platform-neutral. A Pi adapter may provide host capability metadata and authentication state through a narrow interface, but must not bypass host permissions or treat client-side callbacks as proof of payment.

## Acceptance gates
1. Official SDK version and integration steps are verified against current Pi documentation.
2. Backend verification is implemented and tested.
3. No secrets are present in frontend source or build artifacts.
4. User denial/cancellation and unavailable SDK paths degrade safely.
5. Browser regression tests pass in Pi Browser.
6. App listing and production approval are confirmed by Pi, not inferred from a successful web build.

Until those gates pass, the project must be described as Pi-oriented and Pi-integration-ready only at the architecture boundary, not Pi-integrated.
