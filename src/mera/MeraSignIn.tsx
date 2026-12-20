import { useVenueIdentity, VenueMark } from "./ui/VenueIdentity";
import { brandingStyle } from "./branding";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { api, type User } from "../api";
import { MeraBrand } from "./ui/MeraBrand";
import { GoogleSignIn, type GoogleSignInResult } from "./ui/GoogleSignIn";

export default function MeraSignIn({
  mode = "organization",
  onSignedIn,
}: {
  mode?: "organization" | "operator";
  onSignedIn?: (user: User) => void;
}) {
  const operator = mode === "operator";
  const venue = useVenueIdentity(!operator);
  const resetRequested =
    !operator &&
    new URLSearchParams(window.location.search).get("reset") === "1";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const user = await api<User>("/login", "POST", { username, password });
      setPassword("");
      if (
        onSignedIn &&
        !new URLSearchParams(window.location.search).has("next")
      )
        onSignedIn(user);
      else
        window.location.assign(
          operator ? "/mera/platform" : safeMeraNext(window.location.search),
        );
    } catch (cause) {
      const message =
        cause instanceof Error
          ? cause.message
          : "Sign-in could not be completed.";
      setError(
        message.startsWith("Cannot reach the store server.")
          ? "We couldn’t reach Mera. Check your connection and try again."
          : message,
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  function signedInWithGoogle({ created, user }: GoogleSignInResult) {
    if (created) {
      window.location.assign("/mera/workspace?setup=1");
      return;
    }
    if (onSignedIn && !new URLSearchParams(window.location.search).has("next"))
      onSignedIn(user);
    else window.location.assign(safeMeraNext(window.location.search));
  }
  return (
    <div
      className="mera-signin mera-identity"
      style={
        venue
          ? ({
              ...brandingStyle({ primary: venue.primary }),
              "--mera-forest": "var(--mc-link)",
            } as React.CSSProperties)
          : undefined
      }
    >
      <header className="mera-signin-header">
        <a href="/mera" aria-label={venue ? `${venue.name} home` : "Mera home"}>
          {venue ? <VenueMark venue={venue} /> : <MeraBrand />}
        </a>
        <a href={operator ? "/mera/workspace" : "/mera"}>
          {operator ? "Owner or staff sign-in" : "Back to Mera"}
        </a>
      </header>
      <main className="mera-signin-layout">
        <section
          className="mera-signin-intro"
          aria-labelledby="mera-signin-title"
        >
          <h1 id="mera-signin-title">
            {operator ? (
              <>Sign in as a Mera operator</>
            ) : (
              <>Sign in to {venue?.name || "your workspace"}</>
            )}
          </h1>
          <p>
            {operator
              ? "A restricted workspace for authorized Mera operators. Organization accounts do not grant platform access."
              : "Sign in with your email and password."}
          </p>

          <a href={operator ? "/mera/workspace" : "/mera/signup"}>
            {operator
              ? "Looking for your organization workspace?"
              : "New business? Create an owner account"}
            <ArrowRight aria-hidden="true" />
          </a>
        </section>
        <section
          className="mera-signin-panel"
          aria-labelledby="mera-signin-form-title"
        >
          <h2 id="mera-signin-form-title">
            {operator ? "Sign in as an operator" : "Account details"}
          </h2>
          <p>
            {operator
              ? "Use the account provisioned for your Mera operator role."
              : "Use the account you created or your administrator assigned."}
          </p>
          <form onSubmit={signIn} aria-busy={busy}>
            <label htmlFor="mera-signin-username">
              Email
              <input
                id="mera-signin-username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
                maxLength={200}
                disabled={busy}
              />
            </label>
            <label htmlFor="mera-signin-password">Password</label>
            <div className="mera-signin-password">
              <input
                id="mera-signin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                maxLength={200}
                disabled={busy}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" />
                ) : (
                  <Eye aria-hidden="true" />
                )}
              </button>
            </div>
            {error && (
              <div
                className="mera-signin-error"
                role="alert"
                tabIndex={-1}
                ref={errorRef}
              >
                {error}
              </div>
            )}
            <button
              className="mera-signin-submit"
              type="submit"
              disabled={busy}
            >
              {busy
                ? "Signing in…"
                : operator
                  ? "Continue to verification"
                  : "Open workspace"}
              <ArrowRight aria-hidden="true" />
            </button>
          </form>
          {/* Google only knows the main Mera addresses, so venue subdomains keep email sign-in. */}
          {!operator && !venue && (
            <GoogleSignIn mode="signin" onSignedIn={signedInWithGoogle} />
          )}
          {!operator && (
            <p className="mera-signin-help">
              <a href="/mera/signup?resend=1">
                Resend owner verification email
              </a>
            </p>
          )}
          {resetRequested && (
            <div role="status">
              <h2>Reset password</h2>
              <p>
                Contact your organization administrator to reset your password.
                If you own the account, contact Mera support through the Contact
                page on the Mera website.
              </p>
              <a href="/mera/contact">Get account help</a>
            </div>
          )}
          <p className="mera-signin-help">
            {operator
              ? "Need operator access or an authenticator reset? Contact your authorized platform administrator."
              : "Need access or help with your account? Contact your organization administrator."}
          </p>
        </section>
      </main>
      <footer>
        <span>{operator ? "Mera platform administration" : "Mera"}</span>
        <a href="/mera/legal">Privacy & terms preparation</a>
      </footer>
    </div>
  );
}

export function safeMeraNext(search: string) {
  const next = new URLSearchParams(search).get("next");
  if (next?.startsWith("/mera/") && !/[\\\x00-\x20]/.test(next)) {
    const url = new URL(next, window.location.origin);
    if (
      url.origin === window.location.origin &&
      url.pathname.startsWith("/mera/")
    )
      return url.pathname + url.search + url.hash;
  }
  return "/mera/workspace";
}
