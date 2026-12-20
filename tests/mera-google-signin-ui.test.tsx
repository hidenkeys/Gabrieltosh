import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
  url: "http://localhost:3003/mera/workspace",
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
const { render, screen, cleanup, waitFor, act } = await import("@testing-library/react");
const { GoogleSignIn } = await import("../src/mera/ui/GoogleSignIn");

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

test("Google button renders from server config and signs in with the Google credential", async () => {
  const calls: { url: string; body?: string; headers?: any }[] = [];
  let callback: ((response: { credential: string }) => void) | undefined;
  const rendered: any[] = [];
  (window as any).google = {
    accounts: {
      id: {
        initialize: (options: any) => {
          callback = options.callback;
          assert.equal(options.client_id, "client.apps.googleusercontent.com");
          assert.equal(options.context, "signup");
        },
        renderButton: (_element: HTMLElement, options: any) => rendered.push(options),
      },
    },
  };
  globalThis.fetch = (async (url: string, init: any = {}) => {
    calls.push({ url, body: init.body, headers: init.headers });
    if (url.endsWith("/identity/google/config"))
      return json({ enabled: true, clientId: "client.apps.googleusercontent.com" });
    return json({ created: true, user: { id: "u1", name: "Ada", username: "ada@example.invalid", role: "cashier", active: true } });
  }) as any;
  let result: any = null;
  try {
    const view = render(<GoogleSignIn mode="signup" onSignedIn={(value) => (result = value)} />);
    await waitFor(() => assert.ok(screen.getByText("or")));
    assert.equal(rendered.at(-1).text, "continue_with");
    await act(async () => callback?.({ credential: "header.payload.signature" }));
    await waitFor(() => assert.equal(result?.created, true));
    const post = calls.find((call) => call.url === "/api/mera/v1/identity/google");
    assert.deepEqual(JSON.parse(post!.body!), { credential: "header.payload.signature" });
    assert.equal(post!.headers["X-POS-Request"], "1");
    view.unmount();
  } finally {
    cleanup();
    delete (window as any).google;
  }
});

test("a refused Google sign-in shows the server's reason", async () => {
  let callback: ((response: { credential: string }) => void) | undefined;
  (window as any).google = {
    accounts: { id: { initialize: (o: any) => (callback = o.callback), renderButton: () => {} } },
  };
  globalThis.fetch = (async (url: string) =>
    url.endsWith("/config")
      ? json({ enabled: true, clientId: "client.apps.googleusercontent.com" })
      : json({ error: "This account is turned off. Contact your organization administrator." }, 403)) as any;
  try {
    render(<GoogleSignIn mode="signin" onSignedIn={() => assert.fail("should not sign in")} />);
    await waitFor(() => assert.ok(callback));
    await act(async () => callback?.({ credential: "header.payload.signature" }));
    await waitFor(() =>
      assert.equal(
        screen.getByRole("alert").textContent,
        "This account is turned off. Contact your organization administrator.",
      ),
    );
  } finally {
    cleanup();
    delete (window as any).google;
  }
});
