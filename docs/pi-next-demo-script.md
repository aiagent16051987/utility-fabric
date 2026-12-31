# Utility Fabric — Pi Next demo video script

**Target duration:** 2 minutes 45 seconds. Keep the final public video at or below 3 minutes.

## Before recording

- Use the deployed, final build, not a development server.
- If Pi Sign-in has not been configured and tested with the real Developer Portal Client ID, do not show a fake success state. State that the OAuth integration is implemented and that owner-side portal activation is pending, or delay recording until it works.
- If SoloHost has not been installed successfully in Pi Desktop, do not claim it is installable yet.
- Do not show API keys, access tokens, wallet passphrases, private keys, personal information, or browser developer tools containing secrets.

## Timed narration and screen actions

### 0:00–0:20 — Problem

**Screen:** Open Utility Fabric at its public URL.

**Narration:**  
"Pi developers and Node operators often need small utilities, compatibility checks and evidence tools, but these are scattered across different websites and scripts. Utility Fabric brings practical, reusable tools into one free, local-first workspace."

### 0:20–1:05 — Core utility workflow

**Screen:** Demonstrate Smart Forms validation with an invalid and valid sample. Then create a SHA-256 evidence hash and show the module registry.

**Narration:**  
"Smart Forms demonstrates reusable schema-based validation. Evidence Packager creates a local SHA-256 integrity digest for a record. The digest confirms whether the bytes changed; it does not claim that the underlying statement is true. The registry shows the bundled utilities and their versioned metadata."

### 1:05–1:40 — Discovery and trust model

**Screen:** Search for a module, change the host target, show compatibility results, then show permission controls and the workspace panel.

**Narration:**  
"Developers can discover utilities and check declared host compatibility. Permissions are denied by default and are granted explicitly by the host. The workspace manages local preferences; it does not silently download or execute remote code. Community submissions follow a structured review and admission process."

### 1:40–2:15 — Pi integration

**Screen:** In Pi Browser, show the Mainnet Pi SDK authentication panel and complete a real consent/identity check. If recording the public browser view, also show the Pi Sign-in redirect URI and OAuth callback.

**Narration:**  
"Utility Fabric keeps the tools publicly browsable and asks for Pi identity only after the user chooses to sign in. Inside Pi Browser it uses the official Pi SDK in Mainnet mode and verifies the returned token through the bundled SoloHost backend against Pi Platform. Standard browser visitors can use Pi Sign-in. The short-lived access token is not stored by Utility Fabric."

**Important:** Only use this narration after the real Pi SDK flow has succeeded in Pi Browser and the OAuth flow has been tested where applicable. Never fabricate a successful identity screen.

### 2:15–2:35 — Local-first and boundaries

**Screen:** Open the privacy policy. If the SoloHost image is published and installed, show the actual Pi Desktop App tab.

**Narration:**  
"The core workspace does not require paid APIs, a central application server, a wallet connection or a payment. The optional semantic discovery model runs in the browser. The separate Sandbox payment panel is a Testnet diagnostic only, not a production payment service."

### 2:35–2:45 — Close

**Screen:** Return to the main dashboard and show the project name.

**Narration:**  
"Utility Fabric is built to help Pioneers and developers create, discover and reuse practical utilities across the Pi ecosystem."

## Final quality check

- Keep the video public and no longer than 3 minutes.
- Capture the real deployed UI at readable resolution.
- Show only features that work in the recorded build.
- Include the public app URL and repository URL in the video description.
- Add captions or clear narration; avoid background music that obscures speech.
