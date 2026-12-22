# Release pipeline and dependency resolution

The release pipeline enforces submitted → automated-checks-passed → reviewed. Submission requires a source reference. Automated approval requires a 40-character commit, 64-character SHA-256 artifact digest, all declared tests passing, successful security audit, and successful build. Human review is separate and requires reviewer identity and a substantive reason. Automated checks cannot mark a module human-reviewed.

This is a local reference pipeline. It does not fetch remote repositories, run untrusted submissions in isolation, sign artifacts, or persist a central registry.

The dependency resolver supports exact semantic versions, caret and tilde ranges, and wildcard. It selects the highest compatible version, produces dependency-first order, and rejects missing dependencies, ambiguous duplicate versions, invalid ranges and cycles. It does not download packages or execute module code.

## AI boundary

The current platform does not contain a trained AI model or LLM inference runtime. Discovery, compatibility, release gates and dependency resolution are deterministic software. Calling these components AI would be misleading. A future optional local-inference subsystem should use a clearly identified model with model provenance, resource limits and no external API by default.
