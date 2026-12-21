import { openReadinessTarget, readinessStep } from "./readinessTargets";
import { useEffect, useRef, useState } from "react";
import GuestMenuPreview from "./GuestMenuPreview";
import { workspaceApi } from "./api";
export default function OnboardingLaunch({
  onBusy,
  canInvite,
  base,
  organization,
  branding,
  items,
  capabilities,
  contact,
  methods,
  save,
  disabled,
  onFix,
  onOpen,
  onFinished,
}: {
  canInvite?: boolean;
  onBusy?: (busy: boolean) => void;
  base: string;
  organization: any;
  branding: any;
  items: any[];
  capabilities: string[];
  contact: string;
  methods: string[];
  save: any;
  disabled: boolean;
  onFix: (step: number) => void;
  onOpen?: (section: string) => void;
  onFinished: () => void;
}) {
  const [readiness, setReadiness] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [code, setCode] = useState<any>(null),
    [count, setCount] = useState(""),
    [tableStatus, setTableStatus] = useState(""),
    [creating, setCreating] = useState(false);
  const [zone, setZone] = useState("Main floor"),
    [seats, setSeats] = useState("2");
  const validTable = !!zone.trim() && /^[1-9]\d?$|^100$/.test(seats);
  const validCount = /^[1-9]\d?$|^100$/.test(count);
  useEffect(() => {
    onBusy?.(busy);
    return () => onBusy?.(false);
  }, [onBusy, busy]);
  const tableSetup = useRef<HTMLDetailsElement>(null);
  const flight = useRef(false);
  const key = `mera:onboarding-launch:v1:${base}`;
  async function check() {
    setReadiness(await workspaceApi(base + "/readiness"));
  }
  useEffect(() => {
    check().catch((e) => setError(e.message));
  }, [base]);
  async function launch() {
    if (disabled || flight.current) return;
    flight.current = true;
    setBusy(true);
    setError("");
    try {
      if (readiness?.launchState !== "published") {
        let pending = JSON.parse(window.sessionStorage.getItem(key) || "null");
        if (!pending) {
          const preview = await workspaceApi(
            base + "/menu/publication-preview",
          );
          if (!preview.products?.length)
            throw Error("Add at least one available menu item.");
          pending = {
            requestKey: crypto.randomUUID(),
            previewHash: preview.previewHash,
            expectedVersion: preview.publishedVersion,
          };
          window.sessionStorage.setItem(key, JSON.stringify(pending));
          if (window.sessionStorage.getItem(key) !== JSON.stringify(pending))
            throw Error("Could not save your launch attempt. Try again.");
        }
        // The original request key and reviewed version survive an uncertain response.
        await save(base + "/menu/publish", "POST", pending, "Menu published.");
        const reviewed = await save(
          base + "/launch-policy",
          "PATCH",
          {
            manualPaymentMethods: methods,
            publicContact: contact,
            launchAcknowledged: true,
          },
          "Payment choices saved.",
        );
        setReadiness(reviewed);
        if (!reviewed?.canPublish)
          throw Error("Finish the remaining checks below, then try again.");
        const launched = await save(
          base + "/launch",
          "POST",
          { confirm: true },
          "You are live.",
        );
        if (launched?.launchState !== "published")
          throw Error("Launch could not be confirmed. Recheck readiness.");
        setReadiness(launched);
      }
      const codes = await workspaceApi(base + "/qr-codes");
      const branchCode =
        codes.codes?.find(
          (c: any) => c.kind === "branch" && c.active !== false,
        ) ||
        (await save(
          base + "/qr-codes",
          "POST",
          { kind: "branch" },
          "QR created.",
        ));
      if (!branchCode?.id || !branchCode?.url)
        throw Error("The menu is live. Retry to finish creating your QR.");
      const completed = await save(
        base.split("/branches/")[0] + "/onboarding",
        "PATCH",
        { step: 5, complete: true, data: {} },
        "Setup complete.",
      );
      if (!completed?.onboarding?.completedAt)
        throw Error(
          "Setup completion could not be confirmed. Retry to finish.",
        );
      setCode(branchCode);
      window.sessionStorage.removeItem(key);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      flight.current = false;
    }
  }
  async function tables() {
    if (flight.current || disabled || !validCount || !validTable) return;
    flight.current = true;
    setBusy(true);
    setError("");
    try {
      setCreating(true);
      setTableStatus("Checking existing tables…");
      const data = await workspaceApi(base + "/workspace");
      const existing = await workspaceApi(base + "/qr-codes");
      // A retry or second click must not print a second QR for the same table.
      const covered = new Set(
        (existing.codes || [])
          .filter((c: any) => c.kind === "table" && c.active !== false)
          .map((c: any) => c.tableId),
      );
      for (let i = 1; i <= Number(count); i++) {
        setTableStatus(`Preparing table ${i} of ${count}…`);
        const name = `Table ${i}`;
        const table =
          data.tables?.find((t: any) => t.name === name) ||
          (await save(
            base + "/tables",
            "POST",
            { name, capacity: Number(seats), zone: zone.trim(), x: 0, y: 0 },
            "Table created.",
          ));
        if (!table?.id) throw Error("Table creation could not be confirmed.");
        if (covered.has(table.id)) continue;
        await save(
          base + "/qr-codes",
          "POST",
          { kind: "table", tableId: table.id },
          "Table QR created.",
        );
      }
      setTableStatus(
        count === "1"
          ? "Table 1 has a QR code."
          : `Tables 1–${count} have QR codes.`,
      );
      await check().catch(() =>
        setError("Recheck readiness to update the launch list."),
      );
    } catch (e) {
      setTableStatus("");
      setError((e as Error).message);
    } finally {
      setCreating(false);
      flight.current = false;
      setBusy(false);
    }
  }
  return (
    <section aria-label="Go live">
      {items.length ? (
        <GuestMenuPreview
          itemBase={base}
          organization={organization}
          branding={branding}
          items={items}
        />
      ) : (
        <p>Add menu items to preview your menu.</p>
      )}
      {error && <p role="alert">{error}</p>}
      {readiness?.checks
        ?.filter((c: any) => c.status !== "ready")
        .map((c: any) =>
          c.id === "menu" && items.some((i) => i.available !== false) ? (
            <p key="menu">Go live will publish your saved menu.</p>
          ) : (
            <div key={c.id}>
              <p>
                {c.label}: {c.detail}
              </p>
              <button
                type="button"
                disabled={busy || disabled}
                onClick={() => {
                  if (c.id === "table_service" && tableSetup.current) {
                    tableSetup.current.open = true;
                    tableSetup.current.querySelector("input")?.focus();
                    return;
                  }
                  c.fixTarget in readinessStep
                    ? onFix(readinessStep[c.fixTarget])
                    : openReadinessTarget(c.fixTarget || "business", onOpen);
                }}
              >
                Fix {c.label}
              </button>
            </div>
          ),
        )}
      {capabilities.includes("table_service") && (
        <details ref={tableSetup} className="mera-table-batch">
          <summary>Create tables and QR codes</summary>
          <p id="batch-help">
            Enter a total from 1 to 100. Area and seats apply only to new
            tables. Existing table names and active codes are reused.
          </p>
          <label>
            Dining area
            <input
              disabled={disabled || busy}
              maxLength={80}
              value={zone}
              onChange={(e) => setZone(e.target.value)}
            />
          </label>
          <label>
            Seats per table
            <input
              inputMode="numeric"
              disabled={disabled || busy}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
            />
          </label>
          {!validTable && (
            <p role="status">
              Name the area and enter 1 to 100 seats per table.
            </p>
          )}
          <label>
            Number of tables
            <input
              aria-describedby="batch-help"
              disabled={disabled || busy}
              aria-invalid={!!count && !validCount}
              placeholder="e.g. 12"
              inputMode="numeric"
              pattern="[0-9]+"
              value={count}
              onChange={(e) => {
                setCount(e.target.value);
                setTableStatus("");
              }}
            />
          </label>
          <button
            type="button"
            disabled={disabled || busy || !validCount || !validTable}
            onClick={tables}
          >
            Create tables and QRs
          </button>
          <p role="status">
            {count && !validCount
              ? "Enter a whole number from 1 to 100."
              : tableStatus}
          </p>
        </details>
      )}
      {!code && (
        <section className="mera-review">
          <h3>Before you open</h3>
          <p>
            Go live publishes your menu for guests. Check item prices and
            confirm your team can see incoming orders before sharing the codes.
          </p>
          {canInvite && onOpen && (
            <button
              disabled={disabled || busy}
              type="button"
              onClick={() => onOpen("team")}
            >
              Invite staff and choose roles
            </button>
          )}
        </section>
      )}
      {code ? (
        <div role="status">
          <h3>Your menu is live</h3>
          <a href={code.url} target="_blank" rel="noreferrer">
            Open menu
          </a>
          <a
            href={`/api/mera/v1${base}/qr-codes/${code.id}/image.png`}
            download
          >
            Download QR
          </a>
          <p>
            Scan the QR code to check the menu and prices. Any order you submit
            goes to your team as a live order.
          </p>
          <button type="button" onClick={onFinished}>
            Continue to overview
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="primary"
          disabled={disabled || busy}
          onClick={launch}
        >
          {busy && !creating ? "Going live…" : "Go live"}
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => check().catch((e) => setError(e.message))}
      >
        Recheck readiness
      </button>
    </section>
  );
}
