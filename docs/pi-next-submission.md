# Pi Next 2026 submission package

## Product

**Name:** Utility Fabric

**Short description:** A free, local-first utility workspace for Pi Node operators and developers. It brings reusable browser tools, module discovery, compatibility checks, explicit permission handling and evidence packaging into one installable workspace.

**Problem:** Pi developers and Node operators often assemble small utilities and integration checks from scattered tools. Utility Fabric provides a reusable, local-first place to discover and run trusted, bundled utilities without requiring paid APIs or a central hosted backend.

**What is distinctive:** A combined utility workspace and developer-facing module SDK, with deny-by-default host permissions, evidence-aware release states, a structured community admission path and an optional local semantic discovery model.

## Submission route

Target the **SoloHost app** route for Pi Next. This repository includes a static web image build and the two SoloHost package files. SoloHost installs an already-published public Docker image; it does not build from source.

- Compose: `solohost/docker-compose.yml`
- Install form: `solohost/config_options.yml`
- Image: `ghcr.io/aiagent16051987/utility-fabric:0.1.0`
- Container listens on port 8080; SoloHost maps it to loopback host port 18080.
- No install-time API keys, wallet secrets, or paid service credentials are required for the core workspace.

## Pi Next official requirements to complete

- Register the developer/team in Pi Next using Pi Developer Web Console.
- Publish the app package through SoloHost in Pi Desktop and record the resulting SoloHost App ID.
- Submit that App ID in the Pi Next Developer Web Console.
- Publish a public demo video of no more than 3 minutes and include its URL.
- Provide accurate English name/description, a brand-safe logo and interface preview images.
- Confirm the current SoloHost-specific listing checklist in Pi Desktop before submission.

## PiNet note

PiNet URLs are provisioned through the Pi Developer Portal only after an app is listed in the Pi Ecosystem and a verified app domain/subdomain is configured. A GitHub Pages URL is not itself a PiNet URL. Do not claim a PiNet URL until the Pi Developer Portal issues one. The SoloHost submission route uses a SoloHost App ID; confirm whether the hackathon submission form requires a separate PiNet URL for this route.

## Privacy

The public privacy policy is served at `/privacy.html`. It describes browser-local processing, optional third-party model asset downloads and the optional user-configured Pi Sandbox backend.

## Honest product boundaries

- Core workspace functions without Pi payments or a hosted backend.
- The Pi Sandbox panel is a Testnet diagnostic, not a production payment integration.
- The local semantic model is an optional sentence-embedding feature, not a generative AI agent.
- The community admission validator checks package structure and metadata; it does not execute third-party code or certify safety.
- The current SDK host is not a hostile-code sandbox. Only explicitly bundled/reviewed code should be run.

## Three-minute demo outline

1. 0:00–0:20 — problem and Utility Fabric overview.
2. 0:20–1:15 — run Smart Forms, create an Evidence Packager hash, and show the module registry.
3. 1:15–1:55 — discover a compatible module and demonstrate explicit permission controls.
4. 1:55–2:30 — show Pi integration diagnostics and explain that the optional payment panel is Testnet-only.
5. 2:30–2:50 — show SoloHost installation and local-first architecture.
6. 2:50–3:00 — explain who benefits and how the project adds practical utility to Pi.

Record the actual installed app and actual flows. Do not narrate unimplemented capabilities as complete.

## Pre-submit checklist

- [ ] Main CI green on the final commit.
- [ ] Public container image exists and can be pulled without credentials.
- [ ] SoloHost hosted validator returns `Result: OK`.
- [ ] Install through Pi Desktop and verify the App tab renders.
- [ ] Check all interactive controls on the installed app.
- [ ] Capture genuine preview screenshots.
- [ ] Record and publish the demo video (maximum 3 minutes).
- [ ] Confirm team registration and final submission in Developer Web Console.
- [ ] Save the submitted app ID and submission confirmation.
