import { buildPiSignInUrl, parsePiSignInCallback, verifyPiIdentity, type PiIdentity } from "../core/pi-sign-in";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function currentRedirectUri(): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  return url.toString();
}

export function createPiSignInPanel(): HTMLElement {
  const panel = el("section", "panel registry pi-signin-panel");
  panel.append(
    el("p", "eyebrow", "PI IDENTITY · OPTIONAL SIGN-IN"),
    el("h3", undefined, "Sign in with Pi"),
    el("p", "fine", "Browse the public tools without signing in. Connect a Pi account only when you choose. The app verifies your identity with Pi Platform and keeps no access token after verification.")
  );

  const clientLabel = el("label", undefined, "Pi OAuth Client ID");
  const clientId = el("input") as HTMLInputElement;
  clientId.type = "text";
  clientId.autocomplete = "off";
  clientId.spellcheck = false;
  clientId.maxLength = 256;
  clientId.placeholder = "Paste the public Client ID from Pi Developer Portal";
  clientLabel.append(clientId);

  const redirectLabel = el("label", undefined, "Exact redirect URI to register in Developer Portal");
  const redirect = el("input") as HTMLInputElement;
  redirect.readOnly = true;
  redirect.value = currentRedirectUri();
  redirectLabel.append(redirect);

  const controls = el("div", "pi-signin-controls");
  const signIn = el("button", undefined, "Sign in with Pi");
  const signOut = el("button", "secondary", "Sign out");
  signOut.disabled = true;
  controls.append(signIn, signOut);

  const status = el("p", "fine", "Not signed in. No Pi identity is required to use the core utilities.");
  status.setAttribute("aria-live", "polite");
  const identityCard = el("div", "pi-identity-card");
  identityCard.hidden = true;
  panel.append(clientLabel, redirectLabel, controls, status, identityCard,
    el("p", "fine", "Setup required once: verify your app domain, enable Pi Sign-in, copy its public OAuth Client ID, and register the exact redirect URI shown above. The Client ID is public; never enter a wallet passphrase or private key."));

  let identity: PiIdentity | undefined;

  const showIdentity = (value: PiIdentity) => {
    identity = value;
    identityCard.replaceChildren();
    identityCard.append(
      el("strong", undefined, "Pi identity verified"),
      el("p", undefined, "Username: " + value.username),
      el("small", undefined, "App-specific UID: " + value.uid)
    );
    identityCard.hidden = false;
    signIn.disabled = true;
    signOut.disabled = false;
    status.textContent = "Pi Platform verified this identity. The short-lived access token was discarded.";
  };

  const consumeCallback = async () => {
    if (!window.location.hash) return;
    const fragment = window.location.hash;
    const expectedState = window.sessionStorage.getItem("pi_signin_state");
    window.sessionStorage.removeItem("pi_signin_state");
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    try {
      const callback = parsePiSignInCallback(fragment, expectedState);
      const verified = await verifyPiIdentity(callback.accessToken);
      showIdentity(verified);
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Pi Sign-in failed.";
    }
  };

  signIn.addEventListener("click", () => {
    try {
      const id = clientId.value.trim();
      if (!id) throw new Error("Enter the public OAuth Client ID from Pi Developer Portal.");
      if (!window.crypto?.randomUUID) throw new Error("A secure browser context with crypto.randomUUID is required.");
      const state = window.crypto.randomUUID();
      const url = buildPiSignInUrl(id, currentRedirectUri(), state);
      window.sessionStorage.setItem("pi_signin_state", state);
      status.textContent = "Redirecting to Pi authentication…";
      window.location.assign(url);
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Could not start Pi Sign-in.";
    }
  });

  signOut.addEventListener("click", () => {
    identity = undefined;
    identityCard.replaceChildren();
    identityCard.hidden = true;
    signIn.disabled = false;
    signOut.disabled = true;
    status.textContent = "Signed out. No Pi identity is retained by this page.";
  });

  void consumeCallback();
  return panel;
}
