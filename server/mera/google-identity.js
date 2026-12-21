// Google sign-in for Mera using Google Identity Services ID tokens.
// The browser receives a signed ID token from Google and posts it here; the server checks the
// signature against Google's published keys, the audience (our client ID), issuer, expiry and
// that Google has verified the email. No client secret or redirect URI is involved.
import { createPublicKey, verify as verifySignature, randomUUID, randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { isEmailRecipientAllowed } from "./email-provider.js";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const fail = (message, status = 400, code = "GOOGLE_SIGN_IN_ERROR") =>
  Object.assign(new Error(message), { status, code });
const GOOGLE_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);
const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const CLOCK_SKEW_SECONDS = 60;
const SESSION_MS = 12 * 3600000;

export function googleClientIds(env = process.env) {
  return String(env.GOOGLE_OAUTH_CLIENT_ID || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export const GOOGLE_IDENTITY_SCHEMA =
  "CREATE TABLE IF NOT EXISTS mera_google_accounts(user_id TEXT PRIMARY KEY REFERENCES users(id),google_sub TEXT UNIQUE NOT NULL,email TEXT NOT NULL,linked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,last_sign_in_at TIMESTAMPTZ)";

const decodeSegment = (segment) => {
  const json = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(json);
};

export function createGoogleVerifier({
  clientIds,
  fetchImpl = fetch,
  jwksUrl = GOOGLE_JWKS_URL,
  now = () => Date.now(),
} = {}) {
  const audiences = new Set(clientIds);
  let keys = new Map();
  let expiresAt = 0;
  let fetchedAt = 0;
  let pending = null;

  async function refresh() {
    const response = await fetchImpl(jwksUrl, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw fail("Google sign-in is unavailable right now. Try again shortly.", 503, "GOOGLE_UNAVAILABLE");
    const document = await response.json();
    const next = new Map();
    for (const jwk of document?.keys || []) {
      if (jwk.kty !== "RSA" || (jwk.alg && jwk.alg !== "RS256") || (jwk.use && jwk.use !== "sig") || !jwk.kid) continue;
      try {
        next.set(jwk.kid, createPublicKey({ key: { kty: "RSA", n: jwk.n, e: jwk.e }, format: "jwk" }));
      } catch {
        /* Skip keys that cannot be parsed. */
      }
    }
    let ttl = 3600;
    const maxAge = /max-age=(\d+)/i.exec(response.headers?.get?.("cache-control") || "");
    if (maxAge) ttl = Number(maxAge[1]);
    keys = next;
    fetchedAt = now();
    expiresAt = fetchedAt + ttl * 1000;
  }

  async function keyFor(kid) {
    const fresh = now() < expiresAt;
    if (fresh && keys.has(kid)) return keys.get(kid);
    // A warm cache that lacks the key refreshes at most once a minute so unknown key IDs can't force downloads.
    if (fresh && now() - fetchedAt < 60000) throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    pending ??= refresh().finally(() => {
      pending = null;
    });
    await pending;
    const key = keys.get(kid);
    if (!key) throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    return key;
  }

  return async function verifyGoogleCredential(credential) {
    const parts = typeof credential === "string" ? credential.split(".") : [];
    if (parts.length !== 3) throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    let header, claims;
    try {
      header = decodeSegment(parts[0]);
      claims = decodeSegment(parts[1]);
    } catch {
      throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    }
    if (header?.alg !== "RS256" || typeof header.kid !== "string")
      throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    const key = await keyFor(header.kid);
    const signed = verifySignature(
      "RSA-SHA256",
      Buffer.from(`${parts[0]}.${parts[1]}`),
      key,
      Buffer.from(parts[2], "base64url"),
    );
    if (!signed) throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    const seconds = Math.floor(now() / 1000);
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!GOOGLE_ISSUERS.has(claims.iss) || !audience.some((aud) => audiences.has(aud)))
      throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    if (typeof claims.exp !== "number" || claims.exp + CLOCK_SKEW_SECONDS < seconds)
      throw fail("Your Google sign-in expired. Try again.", 401, "GOOGLE_TOKEN_EXPIRED");
    if (typeof claims.iat === "number" && claims.iat - CLOCK_SKEW_SECONDS > seconds)
      throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    if (typeof claims.sub !== "string" || !claims.sub || typeof claims.email !== "string")
      throw fail("Google sign-in could not be verified.", 401, "GOOGLE_TOKEN_INVALID");
    if (claims.email_verified !== true && claims.email_verified !== "true")
      throw fail("Verify this email address with Google, then try again.", 403, "GOOGLE_EMAIL_UNVERIFIED");
    return {
      sub: claims.sub,
      email: claims.email.trim().toLowerCase(),
      name: typeof claims.name === "string" ? claims.name : "",
      givenName: typeof claims.given_name === "string" ? claims.given_name : "",
      familyName: typeof claims.family_name === "string" ? claims.family_name : "",
    };
  };
}

function displayName(profile) {
  const name =
    profile.name.trim() ||
    [profile.givenName, profile.familyName].map((v) => v.trim()).filter(Boolean).join(" ") ||
    profile.email.split("@")[0];
  return name.slice(0, 100);
}

function createLimiter(maximum = 20, windowMs = 900000) {
  const attempts = new Map();
  return (req) => {
    const now = Date.now();
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    const key = req.ip || "unknown";
    const entry = attempts.get(key) || { count: 0, until: now + windowMs };
    if (++entry.count > maximum) throw fail("Too many attempts. Wait fifteen minutes.", 429, "RATE_LIMITED");
    if (attempts.size < 10000 || attempts.has(key)) attempts.set(key, entry);
  };
}

export async function migrateGoogleIdentity(db) {
  await db.query(GOOGLE_IDENTITY_SCHEMA);
}

export function mountGoogleIdentity(router, { db, env = process.env, verifier, limit = createLimiter() }) {
  const clientIds = googleClientIds(env);
  const verify = verifier || (clientIds.length ? createGoogleVerifier({ clientIds }) : null);

  router.get("/identity/google/config", (_req, res) =>
    res.json(clientIds.length ? { enabled: true, clientId: clientIds[0] } : { enabled: false }),
  );

  router.post("/identity/google", async (req, res) => {
    if (!verify) throw fail("Google sign-in is not available.", 404, "GOOGLE_DISABLED");
    limit(req);
    const { credential } = z.object({ credential: z.string().min(20).max(8192) }).strict().parse(req.body);
    const profile = await verify(credential);
    const outcome = await db.transaction(async (c) => {
      const linked = (
        await c.query(
          "SELECT u.* FROM mera_google_accounts g JOIN users u ON u.id=g.user_id WHERE g.google_sub=$1",
          [profile.sub],
        )
      ).rows[0];
      let user =
        linked ||
        (await c.query("SELECT * FROM users WHERE lower(username)=$1", [profile.email])).rows[0];
      let created = false;
      if (user) {
        if (user.role === "admin")
          throw fail("Platform accounts sign in with a password and authenticator.", 403, "GOOGLE_NOT_ALLOWED");
        if (!linked) {
          const other = (
            await c.query("SELECT google_sub FROM mera_google_accounts WHERE user_id=$1", [user.id])
          ).rows[0];
          if (other)
            throw fail(
              "This Mera account is linked to a different Google account. Sign in with your email and password.",
              409,
              "GOOGLE_ACCOUNT_MISMATCH",
            );
        }
        if (!user.active) {
          // A pending owner sign-up becomes verified because Google has confirmed the same email.
          const pending = (
            await c.query(
              "SELECT user_id FROM mera_owner_identities WHERE user_id=$1 AND email=$2 AND verified_at IS NULL",
              [user.id, profile.email],
            )
          ).rows[0];
          if (!pending)
            throw fail(
              "This account is turned off. Contact your organization administrator.",
              403,
              "ACCOUNT_INACTIVE",
            );
          await c.query(
            "UPDATE mera_owner_identities SET verified_at=CURRENT_TIMESTAMP,verification_mode='google' WHERE user_id=$1",
            [user.id],
          );
          await c.query("UPDATE users SET active=true WHERE id=$1", [user.id]);
          user = { ...user, active: true };
        }
      } else {
        if (!isEmailRecipientAllowed(profile.email, env))
          throw fail("Registration is restricted to approved recipients.", 403, "RECIPIENT_NOT_ALLOWED");
        // Google-only accounts get an unusable random password; they can still be given one later.
        const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
        user = {
          id: randomUUID(),
          name: displayName(profile),
          username: profile.email,
          role: "cashier",
          active: true,
        };
        await c.query(
          "INSERT INTO users(id,name,username,password_hash,role,active) VALUES($1,$2,$3,$4,$5,true)",
          [user.id, user.name, user.username, passwordHash, user.role],
        );
        await c.query(
          "INSERT INTO mera_owner_identities(user_id,email,verification_mode,verified_at) VALUES($1,$2,'google',CURRENT_TIMESTAMP)",
          [user.id, profile.email],
        );
        created = true;
      }
      if (linked)
        await c.query("UPDATE mera_google_accounts SET email=$2,last_sign_in_at=CURRENT_TIMESTAMP WHERE user_id=$1", [
          user.id,
          profile.email,
        ]);
      else
        await c.query(
          "INSERT INTO mera_google_accounts(user_id,google_sub,email,last_sign_in_at) VALUES($1,$2,$3,CURRENT_TIMESTAMP)",
          [user.id, profile.sub, profile.email],
        );
      await c.query(
        "INSERT INTO audit(id,user_id,user_name,action,order_id,details) VALUES($1,$2,$3,'signed_in',NULL,$4)",
        [randomUUID(), user.id, user.name, JSON.stringify({ method: "google", created })],
      );
      const token = randomBytes(32).toString("hex");
      await c.query("INSERT INTO sessions(token,user_id,expires_at) VALUES($1,$2,$3)", [
        hash(token),
        user.id,
        new Date(Date.now() + SESSION_MS),
      ]);
      return { user, created, token };
    });
    res.cookie("pos_session", outcome.token, {
      httpOnly: true,
      sameSite: "strict",
      secure: env.COOKIE_SECURE === "true",
      maxAge: SESSION_MS,
    });
    const { user } = outcome;
    res.json({
      created: outcome.created,
      user: { id: user.id, name: user.name, username: user.username, role: user.role, active: user.active },
    });
  });
}
