# Pi Next 2026 submission package

## Product

**Name:** Utility Fabric

**Short description:** A free, local-first utility workspace for Pi Node operators and developers. It brings reusable browser tools, module discovery, compatibility checks, explicit permission handling and evidence packaging into one installable workspace.

**Problem:** Pi developers and Node operators often assemble small utilities and integration checks from scattered tools. Utility Fabric provides a reusable, local-first place to discover and run trusted, bundled utilities without requiring paid APIs or a central hosted backend.

**What is distinctive:** A combined utility workspace and developer-facing module SDK, with deny-by-default host permissions, evidence-aware release states, a structured community admission path and an optional local semantic discovery model.

## Pi authentication

The app provides two user-controlled Pi identity paths. Inside Pi Browser, the default panel initializes Pi SDK v2 with `sandbox:false` and calls `Pi.authenticate(["username"])`. In the SoloHost image, the short-lived access token is sent to the bundled same-origin Node endpoint `POST /api/auth/verify`, which verifies it with Pi Platform `GET /v2/me` and returns only UID/username. The token is not stored and no app session is created. On static GitHub Pages, the panel falls back to a client-side identity comparison for display only.

For standard browsers/PiNet visitors, the separate Pi Sign-in panel uses the documented OAuth implicit flow, validates one-time `state`, clears the callback fragment, and calls the official Pi identity endpoint. Both flows request only username. The app remains browsable without sign-in.

Before live use, the owner must register/configure the Pi app in Developer Portal, complete any account verification requested by the Developer Portal, enable Pi Sign-in, verify the app domain, copy the public OAuth Client ID, and register the exact redirect URI displayed by the app. Pi Sign-in domain verification requires a `validation-key.txt` file at the verified domain root. Confirm that the Developer Portal accepts the GitHub Pages project URL/domain arrangement; if it requires root-domain hosting, the owner must provide a verified root/custom domain before OAuth can be activated. No client secret is used or requested.

## Submission route

**Primary route: SoloHost app.** This is the best fit for Utility Fabric's local-first design: the package runs the frontend and Pi identity verification API on the installer's own computer, so no paid backend or centrally hosted server is required. The owner publishes the public image and submits the resulting SoloHost App ID in Pi Next.

- Compose: `solohost/docker-compose.yml`
- Install form: `solohost/config_options.yml`
- Image: `ghcr.io/aiagent16051987/utility-fabric:0.1.0`
- Container listens on port 8080; SoloHost maps it to loopback host port 18080.
- The local verification API calls only the official Pi Platform `/v2/me` endpoint. It does not store access tokens, user profiles or sessions.
- No install-time API keys, wallet secrets, or paid service credentials are required for the core workspace.

**Secondary route: Mainnet Ecosystem app.** The static GitHub Pages version can be used as a public preview and has Pi Sign-in. A full Mainnet Ecosystem listing additionally requires Pi's Mainnet listing checks and an approved PiNet URL. Do not claim this route is complete until the Pi Developer Portal approves it.

## Pi Next official requirements to complete

- Register the developer/team in Pi Next using Pi Developer Web Console.
- Publish the app package through SoloHost in Pi Desktop and record the resulting SoloHost App ID.
- Submit that App ID in the Pi Next Developer Web Console.
- Publish a public demo video of no more than 3 minutes and include its URL.
- Provide accurate English name/description, a brand-safe logo and interface preview images.
- Confirm the current SoloHost-specific listing checklist in Pi Desktop before submission.

## PiNet note

Pi Next's published submission checklist says every app must integrate with PiNet. PiNet documentation states that a PiNet URL can be registered only after the app is listed in the Pi Ecosystem and a verified app domain/subdomain is configured. A GitHub Pages URL is not itself a PiNet URL. Do not claim PiNet integration until the Pi Developer Portal issues the URL. The SoloHost submission route uses a SoloHost App ID; confirm with the current Developer Console whether SoloHost has a separate accepted PiNet path or whether a Mainnet Ecosystem listing is also required. This is a submission-critical external gate, not something repository code can complete.

## Privacy

The public privacy policy is served at `/privacy.html`. It describes browser-local processing, optional third-party model asset downloads, Pi SDK Mainnet identity verification in the SoloHost image, Pi Sign-in OAuth and the optional user-configured Pi Sandbox backend.

## Honest product boundaries

- Core workspace functions without Pi payments or a hosted backend.
- The default Pi SDK authentication panel uses Mainnet mode and only requests username. The SoloHost image verifies the access token server-side against Pi Platform but does not persist tokens or create an application session; the GitHub Pages version falls back to client-side identity display only.
- The optional Testnet diagnostics panel is shown only when the app is opened with `?sandbox=1`; it is not a production payment integration.
- The local semantic model is an optional sentence-embedding feature, not a generative AI agent.
- The community admission validator checks package structure and metadata; it does not execute third-party code or certify safety.
- The current SDK host is not a hostile-code sandbox. Only explicitly bundled/reviewed code should be run.

## Three-minute demo outline

Use the [timed demo video script](pi-next-demo-script.md) when recording. It includes explicit rules against showing unverified features or fabricated sign-in results.

1. 0:00–0:20 — problem and Utility Fabric overview.
2. 0:20–1:15 — run Smart Forms, create an Evidence Packager hash, and show the module registry.
3. 1:15–1:55 — discover a compatible module and demonstrate explicit permission controls.
4. 1:55–2:25 — demonstrate Pi SDK Mainnet authentication in the SoloHost app, and optionally Pi Sign-in in a standard browser (only after both real flows have been configured and tested).
5. 2:25–2:45 — explain local-first privacy and that the optional payment diagnostic is Testnet-only, not a live payment product.
6. 2:45–3:00 — show the SoloHost route if it has been installed successfully, then summarize the utility for Pi developers and Node operators.

Record the actual installed app and actual flows. Do not narrate unimplemented capabilities as complete.

## Pre-submit checklist

- [ ] Main CI green on the final commit.
- [ ] Public container image exists and can be pulled without credentials.
- [ ] Mainnet app is registered and domain ownership is verified in Developer Portal.
- [ ] Pi Sign-in Client ID and verified redirect URI are configured and tested in Pi Browser and an ordinary browser.
- [ ] Pi Ecosystem listing is approved and official PiNet URL is issued.
- [ ] If using SoloHost, hosted validator returns `Result: OK`, the image is public, and the installed App tab renders.
- [ ] Check all interactive controls in the chosen production route.
- [ ] Capture genuine preview screenshots.
- [ ] Record and publish the demo video (maximum 3 minutes).
- [ ] Confirm team registration and final submission in Developer Web Console.
- [ ] Save the submitted app ID and submission confirmation.
