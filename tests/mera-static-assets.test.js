import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { staticAssets } from "../server/mera/static-assets.js";
test("only hashed, negotiated frontend assets get Brotli; APIs and writes pass through", (t) => {
  const root = mkdtempSync(join(tmpdir(), "mera-assets-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "assets"));
  mkdirSync(join(root, ".vite"));
  writeFileSync(join(root, "assets/main-abc12345.js.br"), "fixture");
  writeFileSync(
    join(root, ".vite/manifest.json"),
    JSON.stringify({
      "src/mera/Signup.tsx": { file: "assets/signup-abcdef01.js" },
    }),
  );
  const handler = staticAssets(root);
  function request(path, encoding = "br", method = "GET") {
    const headers = {},
      req = {
        path,
        method,
        get: () => encoding,
        acceptsEncodings: () => encoding,
      };
    const res = {
      set: (key, value) => (headers[key] = value),
      vary: (key) => (headers.Vary = key),
      type: (value) => (headers.type = value),
      sendFile: (file) => (headers.file = file),
    };
    handler(req, res, () => (headers.next = true));
    return headers;
  }
  const path = "/assets/main-abc12345.js";
  assert.equal(request(path)["Content-Encoding"], "br");
  assert.equal(request(path, "identity").next, true);
  assert.equal(request(path, "br", "POST").next, true);
  assert.equal(request("/assets/other.js").next, true);
  assert.deepEqual(request("/api/mera/v1/workspace"), { next: true });
  assert.equal(
    request("/mera/signup").Link,
    "</assets/signup-abcdef01.js>; rel=modulepreload",
  );
});

test("Brotli assets are served when the build lives under a dot-folder", async (t) => {
  const { default: express } = await import("express");
  const root = join(
    mkdtempSync(join(tmpdir(), "mera-assets-")),
    ".claude",
    "dist",
  );
  t.after(() => rmSync(join(root, "..", ".."), { recursive: true, force: true }));
  mkdirSync(join(root, "assets"), { recursive: true });
  writeFileSync(join(root, "assets/main-abc12345.js"), "plain");
  const { brotliCompressSync } = await import("node:zlib");
  writeFileSync(
    join(root, "assets/main-abc12345.js.br"),
    brotliCompressSync("compressed"),
  );
  const app = express();
  app.use(staticAssets(root));
  app.use(express.static(root));
  const server = app.listen(0);
  t.after(() => server.close());
  await new Promise((done) => server.once("listening", done));
  const url = `http://127.0.0.1:${server.address().port}/assets/main-abc12345.js`;
  const br = await fetch(url, { headers: { "accept-encoding": "br" } });
  assert.equal(br.status, 200);
  assert.equal(br.headers.get("content-encoding"), "br");
  assert.equal(await br.text(), "compressed");
  const plain = await fetch(url, { headers: { "accept-encoding": "identity" } });
  assert.equal(plain.status, 200);
  assert.equal(await plain.text(), "plain");
});
