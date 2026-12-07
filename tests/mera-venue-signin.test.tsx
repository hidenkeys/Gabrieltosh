import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://cafe.meratechnologies.com/mera/workspace",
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
const { render, screen, cleanup, act } = await import("@testing-library/react");
const { MeraLoading } = await import("../src/mera/ui/MeraEntry");
const { default: MeraSignIn } = await import("../src/mera/MeraSignIn");
test("venue loader and sign-in share the public identity request and show the venue initial and colour", async () => {
  let finish!: (response: Response) => void,
    calls = 0;
  globalThis.fetch = (async (url: string) => {
    assert.equal(url, "/api/mera/v1/public/host-branding");
    calls++;
    return new Promise<Response>((resolve) => (finish = resolve));
  }) as any;
  const view = render(<MeraLoading />);
  await act(async () =>
    finish(
      Response.json({ name: "Cafe House", logo: null, primary: "#123456" }),
    ),
  );
  assert(screen.getByRole("heading", { name: "Opening Cafe House…" }));
  assert.equal(
    view.container.querySelector(".mera-venue-initial")?.textContent,
    "C",
  );
  assert.equal(
    (
      view.container.querySelector(".mera-venue-mark") as HTMLElement
    ).style.getPropertyValue("--mc-primary"),
    "#123456",
  );
  view.unmount();
  render(<MeraSignIn />);
  await screen.findByRole("heading", { name: "Sign in to Cafe House" });
  assert.equal(calls, 1);
  assert(screen.getByLabelText("Email"));
  assert(screen.getByLabelText("Password"));
  assert.equal(document.querySelector('a[href="/mera/platform"]'), null);
  cleanup();
});
