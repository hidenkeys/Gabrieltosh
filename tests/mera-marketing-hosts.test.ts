import test from "node:test";
import assert from "node:assert/strict";
import { marketingLinks } from "../src/mera/marketing/marketingHosts";

test("real group and product hosts link to exact product subdomains", () => {
  for (const host of [
    "meratechnologies.com",
    "www.meratechnologies.com",
    "qr.meratechnologies.com",
    "travel.meratechnologies.com",
    "consulting.meratechnologies.com",
  ]) {
    const links = marketingLinks(host);
    for (const product of ["qr", "travel", "consulting"] as const)
      assert.equal(
        links.product(product),
        `https://${product}.meratechnologies.com/`,
      );
  }
});
test("preview, localhost and unrelated hosts use existing local paths", () => {
  for (const host of [
    "localhost",
    "127.0.0.1",
    "mera.up.railway.app",
    "qr.preview.up.railway.app",
    "meratechnologies.com.evil.test",
  ]) {
    const links = marketingLinks(host);
    assert.equal(links.product("qr"), "/mera/qr");
    assert.equal(links.product("travel"), "/mera/travel");
    assert.equal(links.product("consulting"), "/mera/consultancy");
    assert.equal(links.root("/mera/workspace"), "/mera/workspace");
  }
});
test("product hosts return sessions and group navigation to the root", () => {
  for (const product of ["qr", "travel", "consulting"] as const) {
    const links = marketingLinks(`${product}.meratechnologies.com`);
    assert.equal(links.productHost, product);
    assert.equal(links.root(), "https://meratechnologies.com/mera");
    assert.equal(
      links.root("/mera/workspace"),
      "https://meratechnologies.com/mera/workspace",
    );
    assert.equal(
      links.root("/mera/signup"),
      "https://meratechnologies.com/mera/signup",
    );
  }
  assert.equal(marketingLinks("MeraTechnologies.com").productHost, null);
  assert.equal(marketingLinks("app.meratechnologies.com").productHost, null);
});

test("marketingHref sends products to subdomains and the rest to the root site", async () => {
  const { marketingHref } = await import("../src/mera/marketing/marketingHosts");
  assert.equal(marketingHref("/mera/qr", "meratechnologies.com"), "https://qr.meratechnologies.com/");
  assert.equal(marketingHref("/mera/consultancy", "meratechnologies.com"), "https://consulting.meratechnologies.com/");
  assert.equal(marketingHref("/mera/workspace", "qr.meratechnologies.com"), "https://meratechnologies.com/mera/workspace");
  assert.equal(marketingHref("/mera/about", "meratechnologies.com"), "/mera/about");
  assert.equal(marketingHref("/mera/travel", "localhost"), "/mera/travel");
  assert.equal(marketingHref("/mera", "travel.meratechnologies.com"), "https://meratechnologies.com/mera");
});
