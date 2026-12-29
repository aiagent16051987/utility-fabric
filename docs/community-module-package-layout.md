# Community module package layout

Each proposed catalogue entry lives in `community-modules/<manifest-id>/` and must contain:

```text
community-modules/
  org.example.converter/
    manifest.json
    README.md
    src/converter.js
    evidence/validation.md
```

CI validates the strict API v1 manifest, directory/manifest identity, strict SemVer, supported targets and permissions, disabled network access, required files and minimum evidence length. Submitted code is never executed by this validator.

Passing this check means only that the package is structurally admissible for human review. It does not mean the module is safe, compatible in every host, approved by Pi Network, or ready for publication. Maintainers must inspect source, dependencies, data flows, reproducibility and claims. The current runtime is not a hostile-code sandbox.
