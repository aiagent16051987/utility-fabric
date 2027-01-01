# Release verification gates

The pull-request CI pipeline is the release evidence for repository-controlled checks. It must pass on the exact candidate commit before merge.

Required automated gates:

1. Dependency audit.
2. Vitest unit suite.
3. Community module admission tests and package validator.
4. Official SoloHost hosted package validator.
5. Pi backend security contract tests.
6. Pi Passport AST inspection and frontend/backend consistency tests.
7. TypeScript typecheck and production build.
8. Docker image build.
9. Playwright browser regression suite.

A green CI run does not replace owner-side verification of Pi Developer Portal configuration, Pi Browser authentication, SoloHost installation, PiNet eligibility, demo recording, or final Developer Web Console submission.

The v0.1.0 runtime remains a trusted-bundle model. Community package admission validates structure and metadata; it does not execute or sandbox submitted JavaScript.
