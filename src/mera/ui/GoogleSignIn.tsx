import { useEffect, useRef, useState } from "react";
import { api, type User } from "../../api";

type GoogleId = {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
    ux_mode: "popup";
    auto_select: false;
    context: "signin" | "signup";
  }): void;
  renderButton(
    element: HTMLElement,
    options: {
      theme: "outline";
      text: "continue_with" | "signin_with";
      size: "large";
      shape: "pill";
      width: number;
      logo_alignment: "center";
    },
  ): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

type GoogleConfig = { enabled: boolean; clientId?: string };
export type GoogleSignInResult = { created: boolean; user: User };

let configRequest: Promise<GoogleConfig> | undefined;
let scriptRequest: Promise<void> | undefined;

function loadConfig() {
  configRequest ??= api<GoogleConfig>("/mera/v1/identity/google/config").catch(
    () => {
      configRequest = undefined;
      return { enabled: false };
    },
  );
  return configRequest;
}

function loadGoogleScript() {
  if (window.google?.accounts.id) return Promise.resolve();
  scriptRequest ??= new Promise<void>((resolve, reject) => {
    const src = "https://accounts.google.com/gsi/client";
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`,
    );
    const element = existing ?? document.createElement("script");
    element.addEventListener("load", () => resolve(), { once: true });
    element.addEventListener(
      "error",
      () => {
        scriptRequest = undefined;
        reject(new Error("Google unavailable"));
      },
      { once: true },
    );
    if (!existing) {
      element.src = src;
      element.async = true;
      document.head.appendChild(element);
    }
  });
  return scriptRequest;
}

/** "Continue with Google". Renders nothing unless the server has a Google client ID configured. */
export function GoogleSignIn({
  mode,
  onSignedIn,
}: {
  mode: "signin" | "signup";
  onSignedIn: (result: GoogleSignInResult) => void;
}) {
  const button = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const signedIn = useRef(onSignedIn);
  signedIn.current = onSignedIn;
  const [clientId, setClientId] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void loadConfig()
      .then(async (config) => {
        if (!config.enabled || !config.clientId) return;
        await loadGoogleScript();
        if (!cancelled && window.google?.accounts.id)
          setClientId(config.clientId);
      })
      .catch(() => {
        /* The option stays hidden when Google can't be reached. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const google = window.google?.accounts.id;
    const element = button.current;
    if (!clientId || !google || !element) return;
    let cancelled = false;
    google.initialize({
      client_id: clientId,
      ux_mode: "popup",
      auto_select: false,
      context: mode,
      callback: (response) => {
        if (cancelled || busy.current) return;
        busy.current = true;
        setWorking(true);
        setError("");
        api<GoogleSignInResult>("/mera/v1/identity/google", "POST", {
          credential: response.credential,
        })
          .then((result) => {
            if (!cancelled) signedIn.current(result);
          })
          .catch((cause) => {
            if (!cancelled)
              setError(
                cause instanceof Error &&
                  !cause.message.startsWith("Cannot reach the store server.")
                  ? cause.message
                  : "We couldn’t reach Mera. Check your connection and try again.",
              );
          })
          .finally(() => {
            busy.current = false;
            if (!cancelled) setWorking(false);
          });
      },
    });
    let lastWidth = 0;
    const render = () => {
      const width = Math.max(
        200,
        Math.min(400, Math.floor(element.getBoundingClientRect().width)),
      );
      // Re-render only when the width changes; the button's own height change must not loop.
      if (width === lastWidth) return;
      lastWidth = width;
      element.replaceChildren();
      google.renderButton(element, {
        theme: "outline",
        text: mode === "signup" ? "continue_with" : "signin_with",
        size: "large",
        shape: "pill",
        width,
        logo_alignment: "center",
      });
    };
    render();
    const resize =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(render);
    resize?.observe(element);
    return () => {
      cancelled = true;
      resize?.disconnect();
      element.replaceChildren();
    };
  }, [clientId, mode]);

  if (!clientId) return null;
  return (
    <div className="mera-google-signin" aria-busy={working}>
      <div className="mera-google-signin-divider">
        <span>or</span>
      </div>
      <div ref={button} className="mera-google-signin-button" />
      {working && (
        <p className="mera-google-signin-status" role="status">
          Signing in with Google…
        </p>
      )}
      {error && (
        <p className="mera-google-signin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
