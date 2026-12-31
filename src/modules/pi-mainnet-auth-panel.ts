import { initializePiMainnet, type PiAuthResult, type PiSdk } from "../core/pi-sdk-bridge";
import { verifyPiIdentity, type PiIdentity } from "../core/pi-sign-in";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createPiMainnetAuthPanel(): HTMLElement {
  const panel = el("section", "panel registry pi-signin-panel");
  panel.append(
    el("p", "eyebrow", "PI BROWSER · MAINNET SDK AUTH"),
    el("h3", undefined, "Authenticate with Pi"),
    el("p", "fine", "For Pi Browser users: explicitly initialize Pi SDK v2 in Mainnet mode, request only the username scope, and compare the SDK identity with Pi Platform /me. No access token is stored.")
  );

  const controls = el("div", "pi-signin-controls");
  const signIn = el("button", undefined, "Authenticate in Pi Browser");
  const signOut = el("button", "secondary", "Sign out");
  signOut.disabled = true;
  controls.append(signIn, signOut);

  const status = el("p", "fine", "Not authenticated. This control works inside Pi Browser with a registered Mainnet app.");
  status.setAttribute("aria-live", "polite");
  const identityCard = el("div", "pi-identity-card");
  identityCard.hidden = true;
  panel.append(controls, status, identityCard,
    el("p", "fine", "This verifies identity for display in the current browser session only. It does not authorize server-side actions or create a server session. Use the optional Pi Sign-in panel for standard browsers/PiNet visitors."));

  let sdk: PiSdk | undefined;

  const clearIdentity = () => {
    identityCard.replaceChildren();
    identityCard.hidden = true;
    signIn.disabled = false;
    signOut.disabled = true;
  };

  signIn.addEventListener("click", async () => {
    signIn.disabled = true;
    status.textContent = "Loading the official Pi SDK and initializing Mainnet mode…";
    try {
      sdk = await initializePiMainnet();
      status.textContent = "Pi SDK initialized with sandbox:false. Waiting for your explicit authentication consent…";
      const auth: PiAuthResult = await sdk.authenticate(["username"], () => undefined);
      const verified: PiIdentity = await verifyPiIdentity(auth.accessToken);
      if (verified.uid !== auth.user.uid) {
        throw new Error("Pi SDK identity does not match the identity returned by Pi Platform /me.");
      }
      identityCard.replaceChildren(
        el("strong", undefined, "Pi Platform identity verified"),
        el("p", undefined, "Username: " + verified.username),
        el("small", undefined, "App-specific UID: " + verified.uid)
      );
      identityCard.hidden = false;
      signIn.disabled = true;
      signOut.disabled = false;
      status.textContent = "Pi SDK Mainnet authentication and Pi Platform identity check succeeded. The access token was discarded.";
    } catch (error) {
      clearIdentity();
      status.textContent = error instanceof Error ? error.message : "Pi authentication failed.";
    }
  });

  signOut.addEventListener("click", () => {
    clearIdentity();
    status.textContent = "Signed out. This page retains no Pi access token or identity session.";
  });

  return panel;
}
