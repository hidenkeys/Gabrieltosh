import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost/mera/menu/cafe",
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
const { render, screen, fireEvent, cleanup } =
  await import("@testing-library/react");
const { GuestServiceTabs, showBranchPicker } =
  await import("../src/mera/customer/GuestServiceTabs");
test.afterEach(cleanup);
test("branch choice requires multiple branches and an unpinned arrival", () => {
  assert.equal(showBranchPicker(2, true), false);
  assert.equal(showBranchPicker(1, false), false);
  assert.equal(showBranchPicker(2, false), true);
});
test("known QR table removes duplicate join tab; unpinned guests have one join action", () => {
  const props = {
    tab: "menu",
    onChange: () => {},
    tableKnown: true,
    tableService: true,
    visit: false,
    reservations: true,
  };
  const view = render(<GuestServiceTabs {...props} />);
  assert.equal(screen.queryByRole("button", { name: "Join a table" }), null);
  view.rerender(<GuestServiceTabs {...props} tableKnown={false} />);
  assert.equal(
    screen.getAllByRole("button", { name: "Join a table" }).length,
    1,
  );
  assert.equal(screen.queryByRole("button", { name: "Ask for help" }), null);
});
test("More supports keyboard navigation, escape, selection and focus return", () => {
  let selected = "";
  render(
    <GuestServiceTabs
      tab="menu"
      onChange={(v) => (selected = v)}
      tableKnown={false}
      tableService={false}
      visit={false}
      reservations
    />,
  );
  const more = screen.getByRole("button", { name: "More" });
  fireEvent.keyDown(more, { key: "ArrowDown" });
  const help = screen.getByRole("menuitem", { name: "Ask for help" }),
    reserve = screen.getByRole("menuitem", { name: "Reserve a table" });
  assert.equal(document.activeElement, help);
  fireEvent.keyDown(help, { key: "ArrowDown" });
  assert.equal(document.activeElement, reserve);
  fireEvent.keyDown(reserve, { key: "Escape" });
  assert.equal(document.activeElement, more);
  assert.equal(screen.queryByRole("menu"), null);
  fireEvent.click(more);
  fireEvent.click(screen.getByRole("menuitem", { name: "Reserve a table" }));
  assert.equal(selected, "reserve");
  assert.equal(document.activeElement, more);
  assert.equal(more.getAttribute("aria-expanded"), "false");
});
