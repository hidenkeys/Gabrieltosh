import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost:3003/mera/signup",
});
for (const key of ["window", "document", "HTMLElement", "Event", "MouseEvent"])
  Object.defineProperty(globalThis, key, {
    value: (dom.window as any)[key],
    configurable: true,
  });
Object.defineProperty(globalThis, "navigator", {
  value: dom.window.navigator,
  configurable: true,
});
const React = await import("react");
const { render, screen, fireEvent, cleanup, waitFor } =
  await import("@testing-library/react");
const { default: Marketing, LegalInformation } =
  await import("../src/mera/marketing/Marketing");
test.afterEach(() => {
  cleanup();
  dom.reconfigure({ url: "http://localhost:3003/mera" });
});
test("MeraTech distinguishes existing, planned and bespoke offerings without venue photography or public prices", () => {
  window.history.replaceState(null, "", "/mera");
  render(<Marketing />);
  assert.ok(
    screen.getByRole("heading", {
      name: /Software from MeraTech/,
    }),
  );
  for (const path of ["qr", "travel", "consultancy"])
    assert.ok(document.querySelector(`a[href="/mera/${path}"]`));
  assert.equal(
    screen.getAllByRole("link", { name: "Sign in" })[0].getAttribute("href"),
    "/mera/workspace",
  );
  assert.equal(screen.queryByText("Fictional demonstration venue"), null);
  assert.equal(screen.queryByText("Illustrative data"), null);
  assert.equal(document.querySelector('img[src*="bing-chun"]'), null);
  assert.doesNotMatch(
    document.body.textContent || "",
    /₦|15,000|unlimited branches/i,
  );
  assert.equal(screen.getAllByRole("img", { name: "Mera" }).length, 2);
});
test("mobile navigation recovers keyboard focus on dismissal", () => {
  render(<Marketing />);
  const toggle = screen.getByRole("button", { name: "Open menu" });
  fireEvent.click(toggle);
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  fireEvent.keyDown(toggle, { key: "Escape" });
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(document.activeElement, toggle);
});
test("QR shows real guest screens with stable image sizes and no fictional product windows", () => {
  window.history.replaceState(null, "", "/mera/qr");
  render(<Marketing />);
  const images = Array.from(
    document.querySelectorAll<HTMLImageElement>('img[src^="/mera/screens/"]'),
  );
  assert.equal(images.length, 5);
  for (const image of images) {
    assert.ok(image.alt.length > 20);
    assert.ok(Number(image.getAttribute("width")) > 0);
    assert.ok(Number(image.getAttribute("height")) > 0);
    assert.equal(image.getAttribute("decoding"), "async");
  }
  assert.equal(
    images.filter((image) => image.getAttribute("loading") === "eager").length,
    1,
  );
  assert.doesNotMatch(
    document.body.textContent || "",
    /Juniper House|illustration|pricing|subscription/i,
  );
  assert.equal(
    document.querySelector('a[href="/mera/platform/sign-in"]'),
    null,
  );
  const summary = screen.getByText("Which payment methods are available?", {
    selector: "summary",
  });
  fireEvent.keyDown(summary, { key: "Enter" });
  assert.equal(summary.closest("details")?.open, true);
});
test("planned travel routes to interest and does not offer travel login or purchases", () => {
  window.history.replaceState(null, "", "/mera/travel");
  render(<Marketing />);
  assert.ok(document.getElementById("travel-interest"));
  assert.ok(
    screen.getByRole("textbox", { name: "Email address" }).closest("form"),
  );
  assert.doesNotMatch(document.body.textContent || "", /Book now|Buy now|₦/);
});
test("public sign-in links go directly to the workspace without operator advertising", () => {
  window.history.replaceState(null, "", "/mera");
  render(<Marketing />);
  assert.ok(document.querySelector('a[href="/mera/workspace"]'));
  for (const link of screen.getAllByRole("link", { name: "Sign in" }))
    assert.equal(link.getAttribute("href"), "/mera/workspace");
  assert.equal(
    document.querySelector('a[href="/mera/platform/sign-in"]'),
    null,
  );
  assert.equal(
    document.querySelector('main a[href="/mera/travel#travel-interest"]'),
    null,
  );
});
test("legal preparation retains honest approval boundaries and parent navigation", () => {
  render(<LegalInformation />);
  assert.ok(screen.getByText(/No final legal text or customer consent/));
  assert.equal(
    screen
      .getByRole("link", { name: "Return to MeraTech" })
      .getAttribute("href"),
    "/mera",
  );
});

test("group home presents three equal offerings without future-status copy or commercial sections", () => {
  render(<Marketing />);
  assert.equal(document.querySelectorAll(".mx-rail > li").length, 3);
  assert.doesNotMatch(
    document.body.textContent || "",
    /coming soon|planned|subscription|pricing|Juniper House/i,
  );
  assert.equal(document.getElementById("commercial"), null);
});

test("Travel coming-soon section follows the complete feature list", () => {
  window.history.replaceState(null, "", "/mera/travel");
  render(<Marketing />);
  const features = document.getElementById("travel-features")!;
  const status = screen.getByRole("heading", {
    name: "MeraTravel Suite is coming soon",
  });
  assert.equal(features.querySelectorAll("dt").length, 3);
  assert.ok(
    features.compareDocumentPosition(status) &
      dom.window.Node.DOCUMENT_POSITION_FOLLOWING,
  );
  assert.equal(
    document.querySelector('a[href="/mera/platform/sign-in"]'),
    null,
  );
});

test("product subdomain roots select pages and return account actions to the root host", () => {
  for (const [host, title] of [
    ["qr", "Mera QR"],
    ["travel", "MeraTravel Suite"],
    ["consulting", "MeraTech Consultancy"],
  ]) {
    dom.reconfigure({ url: `https://${host}.meratechnologies.com/` });
    const view = render(<Marketing />);
    assert.equal(document.title, `${title}, MeraTech`);
    assert.ok(screen.getByRole("heading", { level: 1 }));
    for (const link of screen.getAllByRole("link", { name: "Sign in" }))
      assert.equal(
        link.getAttribute("href"),
        "https://meratechnologies.com/mera/workspace",
      );
    for (const link of screen.getAllByRole("link", { name: "MeraTech home" }))
      assert.equal(
        link.getAttribute("href"),
        "https://meratechnologies.com/mera",
      );
    if (host === "qr")
      assert.ok(
        document.querySelector(
          'a[href="https://meratechnologies.com/mera/signup"]',
        ),
      );
    view.unmount();
  }
});

test("group cards and product navigation use subdomains on the published root", () => {
  dom.reconfigure({ url: "https://www.meratechnologies.com/mera" });
  render(<Marketing />);
  for (const host of ["qr", "travel", "consulting"]) {
    assert.ok(
      document.querySelector(
        `main a[href="https://${host}.meratechnologies.com/"]`,
      ),
    );
    assert.ok(
      document.querySelector(
        `header a[href="https://${host}.meratechnologies.com/"]`,
      ),
    );
  }
  assert.doesNotMatch(document.body.textContent || "", /coming soon|planned/i);
});
