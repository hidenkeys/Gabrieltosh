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
const { LegalInformationPage } =
  await import("../src/mera/marketing/MarketingSecondary");
const { default: Signup } = await import("../src/mera/Signup");

test("QR page omits commercial copy while billing is off", async () => {
  const { default: Marketing } = await import("../src/mera/marketing/Marketing");
  let reads = 0;
  globalThis.fetch = (async () => { reads++; throw Error("Marketing must not submit"); }) as any;
  try {
    window.history.replaceState({}, "", "/mera/qr");
    render(<Marketing />);
    assert.equal(document.getElementById("commercial"), null);
    assert.equal(screen.queryByRole("link", { name: "Explore Mera QR setup" }), null);
    assert.doesNotMatch(document.body.textContent || "", /subscription and branch terms|₦|13,500|unlimited branches/);
    assert.equal(reads, 0);
  } finally { cleanup(); window.history.replaceState({}, "", "/mera/signup"); }
});
test("M2 legal contents navigate to actual sections without asserting final consent", () => {
  try {
    render(<LegalInformationPage />);
    assert.ok(
      screen.getByRole("heading", { name: "Privacy & terms preparation" }),
    );
    assert.ok(screen.getByText("Pending business and legal approval"));
    for (const link of screen
      .getByRole("navigation", { name: "Policy topics" })
      .querySelectorAll("a")) {
      const target = document.getElementById(
        link.getAttribute("href")!.slice(1),
      );
      assert.ok(target);
      assert.ok(target.querySelector("h2"));
    }
    assert.ok(screen.getByText(/No final legal text or customer consent/));
    assert.ok(screen.getByText(/Marketing consent must be separate/));
    assert.equal(screen.queryByRole("checkbox"), null);
  } finally {
    cleanup();
  }
});
test("M2 blocked signup offers existing workspace without commercial copy or credentials", async () => {
  const calls: string[] = [];
  globalThis.fetch = (async (input: any) => {
    // The Google option asks whether it is configured; it isn't part of the readiness check.
    if (String(input).endsWith("/identity/google/config"))
      return Response.json({ enabled: false });
    calls.push(String(input));
    return Response.json({ registration: "blocked" });
  }) as any;
  try {
    render(<Signup />);
    await screen.findByRole("heading", {
      name: "Registration is awaiting verification setup",
    });
    assert.equal(screen.queryByRole("link", { name: "Discuss plans and terms" }), null);
    assert.equal(
      screen
        .getByRole("link", { name: "Open existing workspace" })
        .getAttribute("href"),
      "/mera/workspace",
    );
    assert.equal(screen.queryByLabelText("Password"), null);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].endsWith("/identity/capabilities"));
  } finally {
    cleanup();
  }
});

test("M2 a removed commercial fragment does not focus missing content", async () => {
  const { default: Marketing } =
    await import("../src/mera/marketing/Marketing");
  const previous = HTMLElement.prototype.scrollIntoView;
  const reached: string[] = [];
  HTMLElement.prototype.scrollIntoView = function () {
    reached.push(this.id);
  };
  try {
    window.history.replaceState({}, "", "/mera/qr#commercial");
    const view = render(<Marketing />);
    assert.deepEqual(reached, []);
    view.unmount();
    reached.length = 0;
    window.history.replaceState({}, "", "/mera#unrecognized");
    render(<Marketing />);
    assert.deepEqual(reached, []);
  } finally {
    cleanup();
    window.history.replaceState({}, "", "/mera/signup");
    HTMLElement.prototype.scrollIntoView = previous;
  }
});

test("enquiry privacy link resolves to factual staging notice with recovery and delivery limits", () => {
  try {
    window.history.replaceState(null, "", "/mera/legal#privacy");
    render(<LegalInformationPage />);
    const privacy = document.getElementById("privacy")!;
    assert.ok(privacy);
    assert.equal(document.activeElement, privacy.querySelector("h2"));
    assert.match(privacy.textContent || "", /synthetic details and documents/);
    assert.match(privacy.textContent || "", /authorized platform operators/);
    assert.match(privacy.textContent || "", /temporary recovery copy/);
    assert.match(privacy.textContent || "", /send no confirmation email/);
    assert.ok(screen.getByText("Pending business and legal approval"));
    assert.equal(
      screen
        .getByRole("link", { name: "Enquiries and Travel interest" })
        .getAttribute("href"),
      "#privacy",
    );
  } finally {
    cleanup();
    window.history.replaceState(null, "", "/mera/signup");
  }
});
