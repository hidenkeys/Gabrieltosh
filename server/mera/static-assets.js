import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Only content-hashed Vite assets. API responses and tenant HTML stay outside this handler.
export function staticAssets(directory) {
  const root = resolve(directory);
  const manifestFile = resolve(root, ".vite/manifest.json");
  const manifest = existsSync(manifestFile)
    ? JSON.parse(readFileSync(manifestFile, "utf8"))
    : {};
  const pages = {
    "/mera/qr": "marketing/Marketing",
    "/mera": "marketing/Marketing",
    "/mera/products": "marketing/Marketing",
    "/mera/signup": "Signup",
    "/mera/workspace": "MeraSignIn",
  };
  return (req, res, next) => {
    if (!["GET", "HEAD"].includes(req.method)) return next();
    const page = /^\/mera\/(menu|store)\//.test(req.path)
      ? "customer/CustomerExperience"
      : pages[req.path];
    if (page) {
      const entry = manifest["src/mera/" + page + ".tsx"];
      const files = [
        entry,
        ...(entry?.imports || []).map((key) => manifest[key]),
      ]
        .map((m) => m?.file)
        .filter((f) => f && /^assets\/[\w.-]+\.js$/.test(f));
      if (files.length)
        res.set(
          "Link",
          [...new Set(files)]
            .map((f) => `</${f}>; rel=modulepreload`)
            .join(", "),
        );
    }
    if (!/^\/assets\/[\w.-]+-[\w-]{8,}\.(js|css)$/.test(req.path))
      return next();
    res.vary("Accept-Encoding");
    const file = resolve(root, req.path.slice(1) + ".br");
    if (
      !req.get("Accept-Encoding") ||
      req.acceptsEncodings("br", "identity") !== "br" ||
      !existsSync(file)
    )
      return next();
    res.type(req.path.endsWith(".css") ? "text/css" : "application/javascript");
    res.set("Content-Encoding", "br");
    // Relative to root: an absolute path through a dot-folder (e.g. a
    // .claude/worktrees checkout) is refused by send's dotfile rule.
    res.sendFile(
      req.path.slice(1) + ".br",
      { root, immutable: true, maxAge: "1y" },
      (err) => {
        if (err && !res.headersSent) {
          res.removeHeader("Content-Encoding");
          next();
        }
      },
    );
  };
}
