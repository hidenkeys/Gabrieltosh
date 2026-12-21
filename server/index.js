import { staticAssets } from "./mera/static-assets.js";
import { readFileSync } from "node:fs";
import https from "node:https";
import { existsSync } from "node:fs";
import express from "express";
import { createApp, errorHandler } from "./app.js";
import { guestMenuHtml, meraSiteHtml } from "./mera/public-branding.js";
import { query, migrate } from "./db.js";
import { seed, createAdmin } from "./seed.js";
import { validateMeraRuntime } from "./mera-security.js";
validateMeraRuntime();
// Hosted production schema changes must be a reviewed, explicit migration step.
if (!(
  process.env.MERA_ENABLED === "true" && process.env.NODE_ENV === "production"
)) {
  await migrate();
  if (process.env.MERA_ENABLED !== "true" || process.env.MERA_DEMO === "true")
    await seed();
}
if (process.env.MEMORY_DB === "true" && process.env.DEMO_PASSWORD) {
  await createAdmin("Store administrator", "admin", process.env.DEMO_PASSWORD);
  console.warn("EPHEMERAL DEVELOPMENT DATABASE: records disappear on restart.");
}
const app = createApp();
if (existsSync("dist/index.html")) {
  const indexTemplate = readFileSync("dist/index.html", "utf8");
  // index:false so "/" reaches the handler below and gets its server-rendered head.
  app.use(staticAssets("dist"));
  app.use(express.static("dist", { index: false }));
  app.get("/{*path}", async (req, res, next) => {
    if (req.path.startsWith("/api/"))
      return res.status(404).json({ error: "Endpoint not found." });
    let html = indexTemplate;
    if (process.env.MERA_ENABLED === "true") {
      try {
        html = await guestMenuHtml(indexTemplate, req, { query });
        if (html === indexTemplate) html = meraSiteHtml(indexTemplate, req);
      } catch (error) {
        // Venue metadata is a nicety; the menu must still load without it.
        console.error("Guest menu metadata unavailable", error?.message);
      }
    }
    res.type("html").send(html);
  });
}
app.use(errorHandler);
const port = Number(process.env.PORT || 3001);
app.listen(port, process.env.HOST || "0.0.0.0", () =>
  console.log(`Bing Chun local POS listening on ${port}`),
);

if (process.env.TLS_CERT_PATH && process.env.TLS_KEY_PATH) {
  const tls = {
    cert: readFileSync(process.env.TLS_CERT_PATH),
    key: readFileSync(process.env.TLS_KEY_PATH),
  };
  https
    .createServer(tls, app)
    .listen(
      Number(process.env.HTTPS_PORT || 3443),
      process.env.HTTPS_HOST || "0.0.0.0",
      () => console.log("Tablet HTTPS listener ready."),
    );
}
