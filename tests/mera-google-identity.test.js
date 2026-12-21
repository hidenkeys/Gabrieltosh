import test from "node:test";
import assert from "node:assert/strict";
import { newDb } from "pg-mem";
import { generateKeyPairSync, createSign, randomUUID } from "node:crypto";
import { migrateMeraIdentity, requireVerifiedOwner } from "../server/mera/identity.js";
import {
  createGoogleVerifier,
  googleClientIds,
  mountGoogleIdentity,
} from "../server/mera/google-identity.js";

const CLIENT_ID = "synthetic-client.apps.googleusercontent.com";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "key-1", alg: "RS256", use: "sig" };
const { privateKey: strangerKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

function sign(claims, { key = privateKey, kid = "key-1" } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", kid, typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({
      iss: "https://accounts.google.com",
      aud: CLIENT_ID,
      iat: now,
      exp: now + 3600,
      sub: "google-sub-1",
      email: "owner@example.invalid",
      email_verified: true,
      name: "Ada Owner",
      ...claims,
    }),
  ).toString("base64url");
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${body}`);
  return `${header}.${body}.${signer.sign(key).toString("base64url")}`;
}

function jwksFetch(counter = { count: 0 }) {
  return async () => {
    counter.count++;
    return {
      ok: true,
      headers: { get: () => "public, max-age=3600" },
      json: async () => ({ keys: [jwk] }),
    };
  };
}

async function fixture(env = {}) {
  const memory = newDb();
  memory.public.none(
    "CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT NOT NULL,username TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL,active BOOLEAN NOT NULL DEFAULT true)",
  );
  memory.public.none(
    "CREATE TABLE sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires_at TIMESTAMPTZ NOT NULL)",
  );
  memory.public.none(
    "CREATE TABLE audit(id TEXT PRIMARY KEY,user_id TEXT,user_name TEXT NOT NULL,action TEXT NOT NULL,order_id TEXT,details JSONB NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  );
  const { Pool } = memory.adapters.createPg();
  const pool = new Pool();
  const db = {
    query: (s, v) => pool.query(s, v),
    transaction: async (fn) => {
      const snapshot = memory.backup();
      try {
        return await fn(db);
      } catch (error) {
        snapshot.restore();
        throw error;
      }
    },
  };
  await migrateMeraIdentity(db);
  const routes = new Map();
  const fullEnv = { GOOGLE_OAUTH_CLIENT_ID: CLIENT_ID, ...env };
  mountGoogleIdentity(
    { get: (path, fn) => routes.set("GET " + path, fn), post: (path, fn) => routes.set("POST " + path, fn) },
    {
      db,
      env: fullEnv,
      limit: () => {},
      verifier: googleClientIds(fullEnv).length
        ? createGoogleVerifier({ clientIds: googleClientIds(fullEnv), fetchImpl: jwksFetch() })
        : undefined,
    },
  );
  async function call(method, path, body) {
    const response = { cookies: {}, body: undefined };
    const handler = routes.get(`${method} ${path}`);
    try {
      await handler(
        { body, ip: "127.0.0.1" },
        {
          cookie(name, value, options) {
            response.cookies[name] = { value, options };
          },
          json(value) {
            response.body = value;
          },
        },
      );
    } catch (error) {
      response.error = error;
    }
    return response;
  }
  return { db, call };
}

test("config hides Google when no client ID is set and shows only the first ID otherwise", async () => {
  const off = await fixture({ GOOGLE_OAUTH_CLIENT_ID: "" });
  assert.deepEqual((await off.call("GET", "/identity/google/config")).body, { enabled: false });
  const disabled = await off.call("POST", "/identity/google", { credential: sign({}) });
  assert.equal(disabled.error.status, 404);
  const on = await fixture({ GOOGLE_OAUTH_CLIENT_ID: `${CLIENT_ID}, second.apps.googleusercontent.com` });
  assert.deepEqual((await on.call("GET", "/identity/google/config")).body, { enabled: true, clientId: CLIENT_ID });
});

test("a new Google user becomes a verified owner with a session", async () => {
  const f = await fixture();
  const result = await f.call("POST", "/identity/google", { credential: sign({ email: "Owner@Example.invalid" }) });
  assert.equal(result.error, undefined);
  assert.equal(result.body.created, true);
  assert.equal(result.body.user.username, "owner@example.invalid");
  assert.equal(result.body.user.name, "Ada Owner");
  assert.match(result.cookies.pos_session.value, /^[a-f0-9]{64}$/);
  assert.equal(result.cookies.pos_session.options.httpOnly, true);
  const identity = (await f.db.query("SELECT * FROM mera_owner_identities")).rows[0];
  assert.equal(identity.verification_mode, "google");
  assert.ok(identity.verified_at);
  // The owner can create an organization.
  await requireVerifiedOwner({ user: { id: result.body.user.id } }, f.db);
  assert.equal((await f.db.query("SELECT count(*)::int AS n FROM sessions")).rows[0].n, 1);
  // Signing in again reuses the same account through the linked Google subject.
  const again = await f.call("POST", "/identity/google", { credential: sign({ email: "renamed@example.invalid" }) });
  assert.equal(again.body.created, false);
  assert.equal(again.body.user.id, result.body.user.id);
  const signIns = (await f.db.query("SELECT user_id,action,details FROM audit ORDER BY created_at")).rows;
  assert.equal(signIns.length, 2);
  assert.ok(signIns.every((row) => row.action === "signed_in" && row.user_id === result.body.user.id && row.details.method === "google"));
});

test("an existing password account signs in with Google and keeps its role", async () => {
  const f = await fixture();
  await f.db.query(
    "INSERT INTO users(id,name,username,password_hash,role,active) VALUES('staff-1','Sam','staff@example.invalid','x','supervisor',true)",
  );
  const result = await f.call("POST", "/identity/google", {
    credential: sign({ email: "staff@example.invalid", sub: "staff-sub" }),
  });
  assert.equal(result.body.created, false);
  assert.equal(result.body.user.id, "staff-1");
  assert.equal(result.body.user.role, "supervisor");
  assert.equal((await f.db.query("SELECT count(*)::int AS n FROM mera_owner_identities")).rows[0].n, 0);
});

test("a pending email sign-up is verified by Google; other inactive accounts stay locked", async () => {
  const f = await fixture();
  await f.db.query(
    "INSERT INTO users(id,name,username,password_hash,role,active) VALUES('pending','P','pending@example.invalid','x','cashier',false),('off','O','off@example.invalid','x','cashier',false)",
  );
  await f.db.query("INSERT INTO mera_owner_identities(user_id,email) VALUES('pending','pending@example.invalid')");
  const pending = await f.call("POST", "/identity/google", {
    credential: sign({ email: "pending@example.invalid", sub: "pending-sub" }),
  });
  assert.equal(pending.error, undefined);
  const identity = (await f.db.query("SELECT * FROM mera_owner_identities WHERE user_id='pending'")).rows[0];
  assert.equal(identity.verification_mode, "google");
  assert.equal((await f.db.query("SELECT active FROM users WHERE id='pending'")).rows[0].active, true);
  const off = await f.call("POST", "/identity/google", { credential: sign({ email: "off@example.invalid", sub: "off-sub" }) });
  assert.equal(off.error.code, "ACCOUNT_INACTIVE");
  assert.equal(off.cookies.pos_session, undefined);
});

test("platform admins, mismatched Google accounts and blocked recipients are refused", async () => {
  const f = await fixture({ MERA_EMAIL_ALLOWED_RECIPIENTS: "allowed@example.invalid" });
  await f.db.query(
    "INSERT INTO users(id,name,username,password_hash,role,active) VALUES('admin','A','admin@example.invalid','x','admin',true),('linked','L','linked@example.invalid','x','cashier',true)",
  );
  await f.db.query("INSERT INTO mera_google_accounts(user_id,google_sub,email) VALUES('linked','original-sub','linked@example.invalid')");
  assert.equal(
    (await f.call("POST", "/identity/google", { credential: sign({ email: "admin@example.invalid", sub: "a" }) })).error.code,
    "GOOGLE_NOT_ALLOWED",
  );
  assert.equal(
    (await f.call("POST", "/identity/google", { credential: sign({ email: "linked@example.invalid", sub: "other" }) })).error.code,
    "GOOGLE_ACCOUNT_MISMATCH",
  );
  assert.equal(
    (await f.call("POST", "/identity/google", { credential: sign({ email: "new@example.invalid", sub: "n" }) })).error.code,
    "RECIPIENT_NOT_ALLOWED",
  );
  assert.equal((await f.db.query("SELECT count(*)::int AS n FROM sessions")).rows[0].n, 0);
});

test("forged, expired, wrong-audience and unverified tokens are rejected", async () => {
  const f = await fixture();
  const cases = [
    [sign({}, { key: strangerKey }), "GOOGLE_TOKEN_INVALID"],
    [sign({ aud: "someone-else.apps.googleusercontent.com" }), "GOOGLE_TOKEN_INVALID"],
    [sign({ iss: "https://evil.example" }), "GOOGLE_TOKEN_INVALID"],
    [sign({ exp: Math.floor(Date.now() / 1000) - 600 }), "GOOGLE_TOKEN_EXPIRED"],
    [sign({ email_verified: false }), "GOOGLE_EMAIL_UNVERIFIED"],
    [sign({}, { kid: "unknown" }), "GOOGLE_TOKEN_INVALID"],
  ];
  for (const [credential, code] of cases) {
    const result = await f.call("POST", "/identity/google", { credential });
    assert.equal(result.error?.code, code, code);
  }
  assert.equal((await f.db.query("SELECT count(*)::int AS n FROM users")).rows[0].n, 0);
});

test("Google signing keys are cached between sign-ins", async () => {
  const counter = { count: 0 };
  const verify = createGoogleVerifier({ clientIds: [CLIENT_ID], fetchImpl: jwksFetch(counter) });
  await verify(sign({}));
  await verify(sign({ sub: randomUUID() }));
  assert.equal(counter.count, 1);
});
