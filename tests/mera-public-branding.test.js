import test from "node:test";
import assert from "node:assert/strict";
import {
  guestMenuHtml,
  publicHostBranding,
  venueIcon,
} from "../server/mera/public-branding.js";
const template =
  '<html><head><title>Mera</title><link rel="icon" href="/mera-icon.svg"></head><body>App</body></html>';
const logo = "/api/mera/v1/public/assets/11111111-1111-4111-8111-111111111111";
function fixture({
  published = true,
  branchPublished = true,
  branding = { logo, primary: "#123456" },
  name = 'A & B <"Cafe"> $&',
} = {}) {
  return {
    query: async (sql) => ({
      rows: sql.startsWith("SELECT o.*")
        ? [
            {
              id: "org",
              name,
              slug: "cafe",
              onboarding: { status: published ? "published" : "draft" },
              branding,
              privateData: "secret",
            },
          ]
        : [
            {
              id: "branch",
              name: 'Main & "West"',
              menu_version: 1,
              settings: {
                launchState: branchPublished ? "published" : "draft",
              },
              published_menu: [{ image: logo }],
            },
          ],
    }),
  };
}
const request = (path = "/mera/menu/cafe/branch") => ({
  path,
  get: () => "cafe.meratechnologies.com",
});
test("guest menu and store HTML contain one escaped venue title, same-origin preview and favicon", async () => {
  for (const path of [
    "/mera/menu/cafe/branch",
    "/mera/store/cafe/branch",
    "/mera/menu/cafe",
  ]) {
    const html = await guestMenuHtml(template, request(path), fixture());
    assert.match(
      html,
      /<title>A &amp; B &lt;&quot;Cafe&quot;&gt; \$&amp; — Menu<\/title>/,
    );
    assert.equal((html.match(/<title>/g) || []).length, 1);
    assert.equal((html.match(/rel="icon"/g) || []).length, 1);
    assert.match(
      html,
      /property="og:description" content="Menu at A &amp; B &lt;&quot;Cafe&quot;&gt; \$&amp;, Main &amp; &quot;West&quot;"/,
    );
    assert.ok(
      html.includes(
        `property="og:image" content="https://cafe.meratechnologies.com${logo}"`,
      ),
    );
    assert.match(html, /property="og:type" content="website"/);
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.doesNotMatch(html, /secret|privateData|mera-icon/);
  }
});
test("unknown, unpublished, missing branch and unrelated requests keep the template unchanged", async () => {
  for (const db of [
    fixture({ published: false }),
    fixture({ branchPublished: false }),
    { query: async () => ({ rows: [] }) },
  ])
    assert.equal(await guestMenuHtml(template, request(), db), template);
  assert.equal(
    await guestMenuHtml(
      template,
      request("/mera/menu/cafe/missing"),
      fixture(),
    ),
    template,
  );
  assert.equal(
    await guestMenuHtml(template, request("/mera/workspace"), fixture()),
    template,
  );
});
test("monogram escapes the initial and uses primary colour; cover and published product images are fallbacks", async () => {
  const svg = decodeURIComponent(
    venueIcon("<Cafe>", { primary: "#123456" }).split(",")[1],
  );
  assert.match(svg, /fill="#123456"/);
  assert.match(svg, /&lt;/);
  assert.doesNotMatch(svg, /<Cafe/);
  for (const branding of [
    { coverImage: logo },
    { logo: "javascript:alert(1)" },
    {},
  ]) {
    const html = await guestMenuHtml(
      template,
      request(),
      fixture({ branding }),
    );
    assert.match(html, /rel="icon" href="data:image\/svg\+xml,/);
    assert.ok(html.includes(`https://cafe.meratechnologies.com${logo}`));
    assert.doesNotMatch(html, /javascript:/);
  }
});
test("request host is HTML-escaped", async () => {
  const html = await guestMenuHtml(
    template,
    { path: "/mera/menu/cafe/branch", get: () => 'host" onload="bad' },
    fixture(),
  );
  assert.match(html, /https:\/\/host&quot; onload=&quot;bad/);
  assert.doesNotMatch(html, / onload="bad/);
});
test("host branding returns only the public name, logo and primary for a published venue", async () => {
  const oldEnabled = process.env.MERA_ENABLED,
    oldDomain = process.env.MERA_ROOT_DOMAIN;
  process.env.MERA_ENABLED = "true";
  process.env.MERA_ROOT_DOMAIN = "meratechnologies.com";
  try {
    for (const published of [true, false]) {
      let body,
        status = 200;
      const res = {
        set() {
          return this;
        },
        status(value) {
          status = value;
          return this;
        },
        json(value) {
          body = value;
          return this;
        },
      };
      await publicHostBranding(fixture({ published }).query)(
        {
          method: "GET",
          path: "/api/mera/v1/public/host-branding",
          hostname: "cafe.meratechnologies.com",
        },
        res,
        (e) => {
          throw e;
        },
      );
      assert.equal(status, published ? 200 : 404);
      if (published)
        assert.deepEqual(Object.keys(body).sort(), ["logo", "name", "primary"]);
    }
  } finally {
    if (oldEnabled === undefined) delete process.env.MERA_ENABLED;
    else process.env.MERA_ENABLED = oldEnabled;
    if (oldDomain === undefined) delete process.env.MERA_ROOT_DOMAIN;
    else process.env.MERA_ROOT_DOMAIN = oldDomain;
  }
});

test("MeraTech pages and product hosts get their own head, never the store template", async () => {
  const { meraSiteHtml } = await import("../server/mera/public-branding.js");
  const previous = process.env.MERA_ROOT_DOMAIN;
  process.env.MERA_ROOT_DOMAIN = "meratechnologies.com";
  const template = '<html><head><title>Bing Chun Surulere · Store workspace</title><link rel="icon" href="/brand/brand-logo.png" /></head><body></body></html>';
  try {
    const qr = meraSiteHtml(template, { hostname: "qr.meratechnologies.com", path: "/" });
    assert.match(qr, /<title>Mera QR, MeraTech<\/title>/);
    assert.match(qr, /href="\/mera-icon.svg"/);
    assert.doesNotMatch(qr, /Bing Chun/);
    const home = meraSiteHtml(template, { hostname: "meratechnologies.com", path: "/mera/" });
    assert.match(home, /<title>MeraTech<\/title>/);
    assert.equal(meraSiteHtml(template, { hostname: "meratechnologies.com", path: "/mera/menu/oak-ember/x" }), template);
    assert.equal(meraSiteHtml(template, { hostname: "oak-ember.meratechnologies.com", path: "/" }), template);
  } finally {
    if (previous === undefined) delete process.env.MERA_ROOT_DOMAIN; else process.env.MERA_ROOT_DOMAIN = previous;
  }
});
