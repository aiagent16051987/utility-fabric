# Contributing
1. Open an issue describing the user problem and proposed change.
2. Keep modules local-first and network-disabled unless a separately reviewed proposal changes the security model.
3. Add tests for normal, invalid, and boundary inputs.
4. Never add secrets, API keys, wallet credentials, or personal data.
5. Do not load arbitrary remote JavaScript at runtime.
6. CI passing means automated checks passed, not independent security review.
7. A maintainer must review permissions, dependencies, provenance, and behavior before marking a module reviewed.