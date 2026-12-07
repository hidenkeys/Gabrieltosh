import DateTimePicker from "./ui/DateTimePicker";
import ChoiceField from "./ui/ChoiceField";
import { useEffect, useState, useRef } from "react";
import { workspaceApi, formatMoney, WorkspaceError } from "./workspace/api";
import { useDialogFocus } from "./ui/useDialogFocus";
import PlatformCompanyInbox from "./company/PlatformCompanyInbox";
import { MeraBrand } from "./ui/MeraBrand";
import {
  Activity,
  ArrowUpRight,
  Building2,
  BriefcaseBusiness,
  Plane,
  DatabaseBackup,
  LifeBuoy,
  ListChecks,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

const subscriptionLabels: Record<string, string> = {
  trialing: "Trial",
  active: "Active",
  past_due: "Past due",
  suspended: "Suspended",
  cancelled: "Cancelled",
};
const subscriptionLabel = (value: string | undefined) =>
  subscriptionLabels[value || ""] ||
  (value ? value.replaceAll("_", " ") : "Not activated");

const platformIcons = [
  Building2,
  LifeBuoy,
  Activity,
  DatabaseBackup,
  ListChecks,
  BriefcaseBusiness,
  Plane,
];
const platformDescriptions: Record<string, string> = {
  consultancy:
    "Review project briefs, assign a handler and track discovery or proposals.",
  travel_interest:
    "Review interest in the planned MeraTravel Suite and keep follow-up notes.",
  organizations: "Find a business, review its setup and manage service access.",
  support: "Review organization requests and keep responses with their cases.",
  health: "Review operational signals, integrations and provider readiness.",
  backups:
    "Check recorded snapshots, transfer outcomes and recovery readiness.",
  audit: "Trace operator actions and the reasons recorded for them.",
};
const platformSections = [
  ["organizations", "Organizations"],
  ["support", "Support inbox"],
  ["health", "Service health"],
  ["backups", "Backups"],
  ["audit", "Audit log"],
  ["consultancy", "Consultancy enquiries"],
  ["travel_interest", "Travel interest"],
];

export default function Platform() {
  const accessHeading = useRef<HTMLHeadingElement>(null);
  const verificationHeading = useRef<HTMLHeadingElement>(null);
  const accessError = useRef<HTMLDivElement>(null);
  const [casesLoading, setCasesLoading] = useState(false);
  const [casesLoaded, setCasesLoaded] = useState(false);
  const reviewDialog = useRef<HTMLDialogElement>(null);
  const reviewTrigger = useRef<HTMLButtonElement | null>(null);
  const [panel, setPanel] = useState("organizations");
  const [subscriptionFilter, setSubscriptionFilter] = useState("all");
  const accessEpoch = useRef(0);
  const principal = useRef<string | null>(null);
  const [data, setData] = useState<any>(null),
    [auth, setAuth] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [code, setCode] = useState(""),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<any>(null),
    [status, setStatus] = useState("trialing"),
    [reason, setReason] = useState(""),
    [actionReasons, setActionReasons] = useState<Record<string, string>>({}),
    [support, setSupport] = useState<any>(null),
    [pendingChange, setPendingChange] = useState<any>(null),
    [reference, setReference] = useState(""),
    [lookup, setLookup] = useState<any>(null),
    [backupReason, setBackupReason] = useState(""),
    [newSlug, setNewSlug] = useState(""),
    [dates, setDates] = useState<Record<string, string>>({
      trialEndsAt: "",
      paidThrough: "",
      dueAt: "",
    }),
    [featureDraft, setFeatureDraft] = useState<Record<string, boolean>>({}),
    [supportCases, setSupportCases] = useState<any[]>([]),
    [caseDrafts, setCaseDrafts] = useState<Record<string, any>>({}),
    [caseError, setCaseError] = useState("");
  useDialogFocus({
    dialogRef: reviewDialog,
    open: !!selected,
    onClose: () => setSelected(null),
    closeDisabled: !!pendingChange,
    initialFocus: "first",
    returnFocusRef: reviewTrigger,
  });
  useEffect(() => {
    if (selected) return;
    if (error) accessError.current?.focus();
    else if (auth && !auth.verified) verificationHeading.current?.focus();
    else if (data) accessHeading.current?.focus();
  }, [error, auth?.verified, auth?.enrolled, !!data]);
  useEffect(() => {
    if (data && !selected) accessHeading.current?.focus();
  }, [panel]);
  async function loadCases(epoch = accessEpoch.current) {
    setCasesLoading(true);
    setCaseError("");
    try {
      const result = await workspaceApi("/platform/support-cases");
      if (epoch !== accessEpoch.current) return;
      setSupportCases(result.cases || []);
      setCasesLoaded(true);
      setCaseError("");
    } catch (e) {
      if (epoch !== accessEpoch.current) return;
      setCaseError((e as Error).message);
    } finally {
      if (epoch === accessEpoch.current) setCasesLoading(false);
    }
  }
  async function load() {
    let epoch = accessEpoch.current;
    setError("");
    setBusy(true);
    try {
      const current = await workspaceApi("/platform/auth");
      if (epoch !== accessEpoch.current) return;
      if (
        current.userId &&
        principal.current &&
        principal.current !== current.userId
      ) {
        epoch = ++accessEpoch.current;
        setData(null);
        setSelected(null);
        setPendingChange(null);
        setLookup(null);
        setSupport(null);
        setSupportCases([]);
        setCaseDrafts({});
        setReason("");
        setActionReasons({});
      }
      if (current.userId) principal.current = current.userId;
      setAuth(current);
      if (current.verified) {
        const next = await workspaceApi("/platform");
        if (epoch !== accessEpoch.current) return;
        setData(next);
        await loadCases(epoch);
      } else {
        setData(null);
        setSupportCases([]);
        setCaseDrafts({});
      }
    } catch (e) {
      if (epoch !== accessEpoch.current) return;
      setError((e as Error).message);
      setData(null);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      void load();
    }, 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const denied = () => {
      accessEpoch.current++;
      setBusy(false);
      setError("Your access changed. Verify your session again.");
      setData(null);
      setAuth(null);
      setCasesLoaded(false);
      setCasesLoading(false);
      setSupportCases([]);
      setCaseDrafts({});
      setSelected(null);
      setSupport(null);
      setLookup(null);
    };
    window.addEventListener("mera:access-denied", denied);
    return () => window.removeEventListener("mera:access-denied", denied);
  }, []);
  async function verify(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await workspaceApi("/platform/auth/verify", "POST", { code });
      setCode("");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function changeSubscription(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const intent = pendingChange || {
      organizationId: selected.id,
      status,
      reason,
      ...Object.fromEntries(
        Object.entries(dates).map(([key, value]) => [
          key,
          value ? value + ":00.000Z" : null,
        ]),
      ),
      requestKey: crypto.randomUUID(),
    };
    setPendingChange(intent);
    try {
      await workspaceApi(
        "/platform/organizations/" + intent.organizationId + "/subscription",
        "PATCH",
        {
          status: intent.status,
          reason: intent.reason,
          requestKey: intent.requestKey,
          trialEndsAt: intent.trialEndsAt,
          paidThrough: intent.paidThrough,
          dueAt: intent.dueAt,
        },
      );
      setPendingChange(null);
      setSelected(null);
      setReason("");
      await load();
    } catch (e) {
      if (
        !pendingChange &&
        e instanceof WorkspaceError &&
        [400, 401, 403, 404, 422].includes(e.status)
      )
        setPendingChange(null);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function supportView() {
    if (
      busy ||
      pendingChange ||
      !selected ||
      (actionReasons.support || "").trim().length < 10
    )
      return;
    const epoch = accessEpoch.current;
    setBusy(true);
    setError("");
    try {
      const result = await workspaceApi(
        "/platform/organizations/" + selected.id + "/support-access",
        "POST",
        { reason: actionReasons.support || "" },
      );
      if (epoch === accessEpoch.current) setSupport(result);
    } catch (e) {
      if (epoch === accessEpoch.current) setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function lookupReference() {
    const epoch = accessEpoch.current;
    setBusy(true);
    setError("");
    setLookup(null);
    try {
      const result = await workspaceApi(
        "/platform/organizations/" + selected.id + "/lookup",
        "POST",
        { reference, reason: actionReasons.lookup || "" },
      );
      if (epoch === accessEpoch.current) setLookup(result);
    } catch (e) {
      if (epoch === accessEpoch.current) setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function approvePolicy() {
    setBusy(true);
    setError("");
    try {
      await workspaceApi(
        "/platform/organizations/" + selected.id + "/policy-approval",
        "POST",
        {
          version: selected.policy.version,
          reason: actionReasons.approval || "",
        },
      );
      setSelected(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function retryBackup(id: string) {
    setBusy(true);
    setError("");
    try {
      await workspaceApi("/platform/backups/" + id + "/retry-upload", "POST", {
        reason: backupReason,
      });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveFeatures() {
    setBusy(true);
    setError("");
    try {
      await workspaceApi(
        "/platform/organizations/" + selected.id + "/feature-flags",
        "PATCH",
        {
          version: selected.features?.version || 1,
          flags: featureDraft,
          reason: actionReasons.features || "",
        },
      );
      setSelected(null);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function renameOrganization(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await workspaceApi(
        "/platform/organizations/" + selected.id + "/rename",
        "POST",
        {
          expectedSlug: selected.slug,
          newSlug,
          reason: actionReasons.address || "",
        },
      );
      setSelected(null);
      setNewSlug("");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function editCase(row: any, key: string, value: string) {
    setCaseDrafts((current) => ({
      ...current,
      [row.id]: {
        version: row.version,
        status: row.status === "open" ? "acknowledged" : row.status,
        customerReply: row.customerReply || "",
        internalNote: "",
        ...current[row.id],
        [key]: value,
      },
    }));
  }
  async function saveCase(row: any) {
    const draft = caseDrafts[row.id] || {
      version: row.version,
      status: row.status === "open" ? "acknowledged" : row.status,
      customerReply: row.customerReply || "",
      internalNote: "",
    };
    setBusy(true);
    setCaseError("");
    try {
      await workspaceApi("/platform/support-cases/" + row.id, "PATCH", draft);
      setCaseDrafts((current) => {
        const next = { ...current };
        delete next[row.id];
        return next;
      });
      await loadCases();
    } catch (e) {
      setCaseError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const organizations = (data?.organizations || []).filter(
    (o: any) =>
      (o.name + " " + o.slug).toLowerCase().includes(search.toLowerCase()) &&
      (data.billingEnabled !== true || subscriptionFilter === "all" ||
        o.subscription?.status === subscriptionFilter),
  );
  return (
    <main
      className={`mera-platform mera-identity ${data ? "has-platform-access" : "mera-platform-access"}`}
    >
      <div className="mera-platform-topbar">
        <a className="mera-platform-home" href="/mera" aria-label="Mera home">
          <MeraBrand />
        </a>
        <span>Platform administration</span>
        <a href="/mera/workspace">
          Organization workspace <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <div className="mera-platform-layout">
        {data && (
          <aside className="mera-platform-sidebar">
            <div className="mera-platform-rail-context">
              <ShieldCheck aria-hidden="true" />
              <div>
                <strong>Operator workspace</strong>
                <span>Restricted access</span>
              </div>
            </div>
            <nav className="mera-platform-nav" aria-label="Platform sections">
              {[
                {
                  label: "BUSINESS OPERATIONS",
                  ids: [
                    "organizations",
                    "support",
                    "consultancy",
                    "travel_interest",
                  ],
                },
                {
                  label: "PLATFORM ASSURANCE",
                  ids: ["health", "backups", "audit"],
                },
              ].map((group) => (
                <div className="mera-platform-nav-group" key={group.label}>
                  <p>{group.label}</p>
                  {platformSections.map(([id, label], index) => {
                    const Icon = platformIcons[index];
                    return group.ids.includes(id) ? (
                      <button
                        key={id}
                        type="button"
                        aria-current={panel === id ? "page" : undefined}
                        onClick={() => setPanel(id)}
                      >
                        <Icon aria-hidden="true" />
                        <span>{label}</span>
                        {id === "support" && supportCases.length > 0 && (
                          <span className="mera-platform-count">
                            {supportCases.length}
                          </span>
                        )}
                      </button>
                    ) : null;
                  })}
                </div>
              ))}
            </nav>
            <p className="mera-platform-rail-note">
              Session-limited access.
              <br />
              Important actions are audited.
            </p>
          </aside>
        )}
        <div className="mera-platform-content">
          <header className="mera-page-heading">
            <div>
              <p className="eyebrow">
                {data ? "Mera operations" : "SECURE OPERATOR ACCESS"}
              </p>
              <h1 ref={accessHeading} tabIndex={-1}>
                {data
                  ? platformSections.find(([id]) => id === panel)?.[1]
                  : "Platform administration"}
              </h1>
              <p>
                {data
                  ? platformDescriptions[panel]
                  : "Sign in with an authorized operator account, then verify your authenticator."}
              </p>
            </div>
            <button className="secondary" onClick={load} disabled={busy}>
              <RefreshCw aria-hidden="true" />{" "}
              {busy ? "Checking…" : "Refresh access"}
            </button>
          </header>
          {error && !selected && (
            <div
              ref={accessError}
              tabIndex={-1}
              role="alert"
              className="info-box"
            >
              {error} <a href="/mera/platform/sign-in">Operator sign-in</a>
            </div>
          )}
          {!auth && !error && <p role="status">Verifying operator access…</p>}
          {auth && !auth.verified && (
            <section className="mera-panel mera-platform-verification">
              <ShieldCheck
                className="mera-platform-verification-icon"
                aria-hidden="true"
              />
              <h2 ref={verificationHeading} tabIndex={-1}>
                Verify your authenticator
              </h2>
              <p>
                Access is bound to this sign-in session and expires after ten
                minutes. Each code can be used once.
              </p>
              {auth.enrolled ? (
                <form onSubmit={verify}>
                  <label>
                    Six-digit code
                    <input
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      required
                    />
                  </label>
                  <button disabled={busy || code.length !== 6}>
                    Verify access
                  </button>
                </form>
              ) : (
                <p role="status">
                  An authorized operator must provision your authenticator
                  before access is available. Public enrollment is disabled.
                </p>
              )}
            </section>
          )}
          {data && (
            <>
              <ChoiceField
                label={<>Platform section</>}
                className="mera-platform-section-select"
                value={panel}
                onChange={(nextValue) => setPanel(nextValue)}
              >
                {platformSections.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </ChoiceField>
              {["consultancy", "travel_interest"].includes(panel) &&
                auth?.userId && (
                  <PlatformCompanyInbox
                    key={`${auth.userId}:${panel}`}
                    actorId={auth.userId}
                    kind={panel as "consultancy" | "travel_interest"}
                  />
                )}
              <section
                className="mera-stat-grid"
                aria-label="Organization overview"
                hidden={panel !== "organizations"}
              >
                {[
                  ["Organizations", data.organizations.length],
                  ...(data.billingEnabled === true ? [[
                    "Proposed monthly base",
                    data.policy?.monthlyPrice == null
                      ? "Not set"
                      : formatMoney(data.policy.monthlyPrice),
                  ]] : []),
                  ["Live collections", "Disabled"],
                  ["Support", "In-app cases"],
                ].map(([label, value]) => (
                  <article className="mera-panel" key={label}>
                    <p>{label}</p>
                    <strong>{value}</strong>
                  </article>
                ))}
              </section>
              {data.operationalSignals && (
                <section
                  className="mera-panel"
                  aria-label="Operational signals"
                  hidden={panel !== "health"}
                >
                  <h2>Operational signals</h2>
                  <p>
                    Orders waiting over 15 minutes:{" "}
                    <strong>
                      {data.operationalSignals.ordersOlderThan15Minutes}
                    </strong>
                    . Review these with the organization; elapsed time alone
                    does not establish a service failure.
                  </p>
                  <p>
                    Export jobs:{" "}
                    {(data.operationalSignals.jobs || [])
                      .map((j: any) => `${j.status}: ${j.count}`)
                      .join(" · ") || "No jobs recorded"}
                    .
                  </p>
                  {data.billingEnabled === true && <p>
                    Invoices:{" "}
                    {(data.operationalSignals.invoices || [])
                      .map((i: any) => `${i.status}: ${i.count}`)
                      .join(" · ") || "No invoices recorded"}
                    . Draft invoices are not collected revenue.
                  </p>}
                  <p>
                    Database snapshot at{" "}
                    {new Date(
                      data.operationalSignals.observedAt,
                    ).toLocaleString()}
                    . External alerts require hosting configuration.
                  </p>
                </section>
              )}
              <section
                hidden={panel !== "support"}
                className="mera-panel"
                aria-busy={casesLoading}
              >
                <h2>Organization support</h2>
                <p>
                  Replies appear in the organization's support inbox. Operator
                  notes stay private; external message delivery is not
                  configured.
                </p>
                {casesLoading && <p role="status">Loading support cases…</p>}
                {caseError && (
                  <div className="info-box">
                    <p role="alert">
                      Support cases could not be loaded. {caseError}
                    </p>
                    <button
                      className="secondary"
                      disabled={casesLoading}
                      onClick={() => void loadCases()}
                    >
                      Retry support cases
                    </button>
                  </div>
                )}
                {!casesLoading &&
                  !caseError &&
                  casesLoaded &&
                  !supportCases.length && <p>No support cases recorded.</p>}
                {!caseError &&
                  supportCases.map((row) => {
                    const draft = caseDrafts[row.id] || row;
                    return (
                      <details
                        key={row.id}
                        style={{
                          padding: "16px 0",
                          borderBottom: "1px solid var(--mera-line)",
                        }}
                      >
                        <summary>
                          {row.reference} ·{" "}
                          {data.organizations.find(
                            (o: any) => o.id === row.organizationId,
                          )?.name || "Organization"}{" "}
                          · {row.subject} · {row.status.replaceAll("_", " ")}
                        </summary>
                        <p style={{ whiteSpace: "pre-wrap" }}>{row.message}</p>
                        <ChoiceField
                          label={<>Status</>}
                          value={
                            draft.status === "open"
                              ? "acknowledged"
                              : draft.status
                          }
                          disabled={busy}
                          onChange={(nextValue) =>
                            editCase(row, "status", nextValue)
                          }
                        >
                          <option value="acknowledged">Acknowledged</option>
                          <option value="in_progress">In progress</option>
                          <option value="resolved">Resolved</option>
                        </ChoiceField>
                        <label>
                          Reply visible to the organization
                          <textarea
                            value={draft.customerReply || ""}
                            maxLength={4000}
                            disabled={busy}
                            onChange={(e) =>
                              editCase(row, "customerReply", e.target.value)
                            }
                          />
                        </label>
                        <label>
                          Private operator note
                          <textarea
                            value={caseDrafts[row.id]?.internalNote || ""}
                            maxLength={4000}
                            disabled={busy}
                            onChange={(e) =>
                              editCase(row, "internalNote", e.target.value)
                            }
                          />
                        </label>
                        {!!row.internalNotes?.length && (
                          <div>
                            <strong>Private notes</strong>
                            {row.internalNotes.map((n: any, i: number) => (
                              <p key={i}>
                                {new Date(n.at).toLocaleString()} · {n.text}
                              </p>
                            ))}
                          </div>
                        )}
                        <button
                          className="secondary"
                          disabled={
                            busy ||
                            (draft.status === "resolved" &&
                              !draft.customerReply?.trim())
                          }
                          onClick={() => saveCase(row)}
                        >
                          Save support response
                        </button>
                      </details>
                    );
                  })}
              </section>
              <section
                hidden={panel !== "organizations"}
                className="mera-panel"
              >
                <div className="mera-platform-section-heading">
                  <div>
                    <h2>Organization directory</h2>
                    <p>{organizations.length} organizations shown</p>
                  </div>
                </div>
                <div className="mera-platform-filters">
                  <label>
                    Find an organization
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Name or organization address"
                    />
                  </label>
                  {data.billingEnabled === true && <ChoiceField
                    label={<>Subscription status</>}
                    value={subscriptionFilter}
                    onChange={(nextValue) => setSubscriptionFilter(nextValue)}
                  >
                    <option value="all">All statuses</option>
                    {[
                      "trialing",
                      "active",
                      "past_due",
                      "suspended",
                      "cancelled",
                    ].map((value) => (
                      <option key={value} value={value}>
                        {subscriptionLabel(value)}
                      </option>
                    ))}
                  </ChoiceField>}
                </div>
                <div
                  className="table-wrap"
                  role="region"
                  aria-label="Organization directory table"
                  tabIndex={0}
                >
                  <table>
                    <thead>
                      <tr>
                        <th>Organization</th>
                        <th>Subdomain</th>
                        {data.billingEnabled === true && <th>Subscription</th>}
                        <th>Branches</th>
                        <th>Operations</th>
                      </tr>
                    </thead>
                    <tbody>
                      {organizations.map((org: any) => (
                        <tr key={org.id}>
                          <td>
                            <strong>{org.name}</strong>
                          </td>
                          <td>{org.slug}</td>
                          {data.billingEnabled === true && <td>
                            <span
                              className="mera-subscription-state"
                              data-state={org.subscription?.status || "unknown"}
                            >
                              {subscriptionLabel(org.subscription?.status)}
                            </span>
                          </td>}
                          <td>{org.branches?.length ?? "—"}</td>
                          <td>
                            <button
                              className="secondary"
                              disabled={busy || !!pendingChange}
                              onClick={(event) => {
                                reviewTrigger.current = event.currentTarget;
                                setSelected(org);
                                setFeatureDraft(
                                  Object.fromEntries(
                                    [
                                      "customer_ordering",
                                      "new_reservations",
                                      "new_table_visits",
                                      "zidi",
                                    ].map((key) => [
                                      key,
                                      org.features?.flags?.[key] !== false,
                                    ]),
                                  ),
                                );
                                setStatus(
                                  org.subscription?.status || "trialing",
                                );
                                setReason("");
                                setActionReasons({});
                                setSupport(null);
                                setLookup(null);
                                setReference("");
                                setDates(
                                  Object.fromEntries(
                                    ["trialEndsAt", "paidThrough", "dueAt"].map(
                                      (key) => [
                                        key,
                                        org.subscription?.[key]?.slice(0, 16) ||
                                          "",
                                      ],
                                    ),
                                  ),
                                );
                              }}
                            >
                              Review organization
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!organizations.length && (
                  <p>No organizations match your search.</p>
                )}
              </section>
              {selected && (
                <dialog
                  ref={reviewDialog}
                  className="mera-platform-review"
                  aria-labelledby="mera-organization-title"
                >
                  <div className="mera-platform-review-heading">
                    <div>
                      <p className="eyebrow">Organization review</p>
                      <h2 id="mera-organization-title">{selected.name}</h2>
                    </div>
                    <button
                      type="button"
                      className="secondary"
                      disabled={!!pendingChange}
                      onClick={() => setSelected(null)}
                    >
                      Close organization
                    </button>
                  </div>
                  {error && (
                    <p className="info-box" role="alert">
                      {error}
                    </p>
                  )}
                  {pendingChange && (
                    <p className="info-box" role="status">
                      The last status change could not be confirmed. Retry the
                      original request before starting another action.
                    </p>
                  )}
                  <p className="mera-platform-org-context">
                    {selected.slug}
                    {data.billingEnabled === true && <> · {subscriptionLabel(selected.subscription?.status)}</>}
                  </p>
                  <details className="mera-platform-operation">
                    <summary>Organization address</summary>
                    <form onSubmit={renameOrganization}>
                      <p>
                        Current address: {selected.slug}. Previous addresses
                        stay reserved for this organization, and existing QR
                        codes keep working. DNS and certificates require
                        separate setup.
                      </p>
                      <label>
                        New organization address
                        <input
                          value={newSlug}
                          onChange={(e) =>
                            setNewSlug(e.target.value.toLowerCase())
                          }
                          pattern="[a-z][a-z0-9]*(-[a-z0-9]+)*"
                          minLength={3}
                          maxLength={50}
                          required
                          disabled={busy || !!pendingChange}
                        />
                      </label>
                      <label>
                        Reason for address change
                        <textarea
                          value={actionReasons.address || ""}
                          onChange={(event) =>
                            setActionReasons((current) => ({
                              ...current,
                              address: event.target.value,
                            }))
                          }
                          minLength={10}
                          maxLength={500}
                          required
                          disabled={busy || !!pendingChange}
                        />
                      </label>
                      <button
                        disabled={
                          busy ||
                          !!pendingChange ||
                          (actionReasons.address || "").trim().length < 10 ||
                          newSlug === selected.slug
                        }
                      >
                        Save organization address
                      </button>
                    </form>
                  </details>
                  {data.billingEnabled === true && <details className="mera-platform-operation" open>
                    <summary>Service status</summary>
                    <form
                      id="mera-platform-service-form"
                      onSubmit={changeSubscription}
                    >
                      <div className="mera-platform-action-reason">
                        <label>
                          Reason for this action
                          <textarea
                            form="mera-platform-service-form"
                            aria-describedby="mera-platform-reason-help"
                            value={reason}
                            disabled={!!pendingChange}
                            onChange={(e) => setReason(e.target.value)}
                            minLength={10}
                            maxLength={500}
                            required
                          />
                        </label>
                        <p id="mera-platform-reason-help">
                          Required for this service status change. This reason
                          is saved in the audit log.
                        </p>
                      </div>
                      <ChoiceField
                        label={<>Service status</>}
                        value={status}
                        disabled={!!pendingChange}
                        onChange={(nextValue) => setStatus(nextValue)}
                      >
                        {[
                          "trialing",
                          "active",
                          "past_due",
                          "suspended",
                          "cancelled",
                        ].map((s) => (
                          <option key={s} value={s}>
                            {subscriptionLabel(s)}
                          </option>
                        ))}
                      </ChoiceField>

                      <details
                        className="mera-platform-operation"
                        onInvalidCapture={(event) => {
                          event.currentTarget.open = true;
                        }}
                      >
                        <summary>Service dates</summary>
                        {[
                          ["trialEndsAt", "Trial ends (UTC)"],
                          ["paidThrough", "Paid through (UTC)"],
                          ["dueAt", "Payment due (UTC)"],
                        ].map(([key, label]) => (
                          <DateTimePicker
                            key={key}
                            label={label}
                            value={dates[key]}
                            disabled={!!pendingChange}
                            availabilityHint={false}
                            onChange={(value) =>
                              setDates({ ...dates, [key]: value })
                            }
                          />
                        ))}
                      </details>
                      <p>
                        Leave unagreed dates blank. A production trial needs an
                        explicit end date; grace periods require approved
                        policy. Manual activation does not collect a payment.
                      </p>
                      <p>
                        Changes are audited. This does not charge an account,
                        verify provider readiness or change an agreed price.
                        Paid active orders remain accessible.
                      </p>
                      <div
                        style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
                      >
                        <button disabled={busy || reason.trim().length < 10}>
                          {pendingChange
                            ? "Retry original status change"
                            : "Save service status"}
                        </button>

                        <button
                          type="button"
                          className="secondary"
                          disabled={!!pendingChange}
                          onClick={() => setSelected(null)}
                        >
                          Close
                        </button>
                      </div>
                    </form>
                  </details>}
                  <details className="mera-platform-operation">
                    <summary>Configuration support</summary>
                    <label>
                      Reason for configuration support
                      <textarea
                        value={actionReasons.support || ""}
                        onChange={(event) =>
                          setActionReasons((current) => ({
                            ...current,
                            support: event.target.value,
                          }))
                        }
                        required
                        minLength={10}
                        maxLength={500}
                        disabled={busy || !!pendingChange}
                      />
                    </label>
                    <p>This reason is saved in the audit log.</p>
                    <button
                      type="button"
                      className="secondary"
                      disabled={
                        busy ||
                        !!pendingChange ||
                        (actionReasons.support || "").trim().length < 10
                      }
                      onClick={supportView}
                    >
                      Open audited configuration support
                    </button>
                    {support && (
                      <p role="status">
                        Configuration opened for {support.organization.name}.
                        Onboarding status:{" "}
                        {support.organization.onboarding?.status ||
                          "In progress"}
                        . Customer records and impersonation are excluded.
                      </p>
                    )}
                  </details>
                  <details className="mera-platform-operation">
                    <summary>Service controls</summary>
                    <label>
                      Reason for service controls
                      <textarea
                        value={actionReasons.features || ""}
                        onChange={(event) =>
                          setActionReasons((current) => ({
                            ...current,
                            features: event.target.value,
                          }))
                        }
                        minLength={10}
                        maxLength={500}
                        required
                        disabled={busy || !!pendingChange}
                      />
                    </label>
                    <p>
                      These controls apply to new requests. Accepted requests,
                      existing service and permitted exports can continue.
                      Provider approval and billing remain separate.
                    </p>
                    {[
                      ["customer_ordering", "New customer orders"],
                      ["new_reservations", "New reservations"],
                      ["new_table_visits", "New walk-in visits"],
                      ["zidi", "New Zidi requests"],
                    ].map(([key, label]) => (
                      <label
                        key={key}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        <input
                          style={{ width: "auto" }}
                          type="checkbox"
                          checked={featureDraft[key] !== false}
                          disabled={busy || !!pendingChange}
                          onChange={(e) =>
                            setFeatureDraft({
                              ...featureDraft,
                              [key]: e.target.checked,
                            })
                          }
                        />
                        {label}
                      </label>
                    ))}
                    <button
                      type="button"
                      className="secondary"
                      disabled={
                        busy ||
                        !!pendingChange ||
                        (actionReasons.features || "").trim().length < 10
                      }
                      onClick={saveFeatures}
                    >
                      Save reviewed service controls
                    </button>
                  </details>
                  <details className="mera-platform-operation">
                    <summary>Reference lookup</summary>
                    <label>
                      Reason for reference lookup
                      <textarea
                        value={actionReasons.lookup || ""}
                        onChange={(event) =>
                          setActionReasons((current) => ({
                            ...current,
                            lookup: event.target.value,
                          }))
                        }
                        minLength={10}
                        maxLength={500}
                        required
                        disabled={busy || !!pendingChange}
                      />
                    </label>
                    <p>
                      Enter an exact order, payment or invoice reference.
                      Results exclude customer names and contact details; every
                      lookup records its reason.
                    </p>
                    <label>
                      Record reference
                      <input
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        maxLength={120}
                      />
                    </label>
                    <button
                      className="secondary"
                      type="button"
                      disabled={
                        busy ||
                        !!pendingChange ||
                        (actionReasons.lookup || "").trim().length < 10 ||
                        reference.trim().length < 3
                      }
                      onClick={lookupReference}
                    >
                      Look up reference
                    </button>
                    {lookup && (
                      <div role="status">
                        {!lookup.records.length ? (
                          <p>No matching reference in this organization.</p>
                        ) : (
                          lookup.records.map((r: any) => (
                            <p key={r.id}>
                              {r.kind} · {r.reference} · {formatMoney(r.amount)}{" "}
                              · {r.status}. Provider and settlement: unverified.
                            </p>
                          ))
                        )}
                      </div>
                    )}
                  </details>
                  {!!selected.branches?.length && (
                    <div>
                      <h3 style={{ marginTop: 24 }}>Branch configuration</h3>
                      {selected.branches.map((b: any) => (
                        <p key={b.id}>
                          {b.name} · {b.timezone} · {b.launch_state || "draft"}{" "}
                          · {b.contact || "No published contact"}
                        </p>
                      ))}
                    </div>
                  )}
                  {data.billingEnabled === true && selected.policy && (
                    <section style={{ marginTop: 24 }}>
                      <h3>Commercial policy review</h3>
                      <p>
                        Current state: {selected.policy.status || "proposed"}.
                        Live billing remains disabled.
                      </p>
                      <dl>
                        {[
                          ["monthlyPrice", "Monthly price"],
                          ["includedBranches", "Included branches"],
                          ["additionalBranchPrice", "Additional branch price"],
                          ["integratedFeeBps", "Integrated fee (basis points)"],
                          ["feePayer", "Fee payer"],
                          ["feeBasis", "Fee basis"],
                          ["refundTreatment", "Refund treatment"],
                          ["trialDays", "Trial days"],
                          ["graceDays", "Grace days"],
                        ].map(([field, label]) => (
                          <div key={field}>
                            <dt>{label}</dt>
                            <dd>
                              {selected.policy[field] == null
                                ? "Not set"
                                : field.toLowerCase().includes("price")
                                  ? formatMoney(selected.policy[field])
                                  : String(selected.policy[field]).replaceAll(
                                      "_",
                                      " ",
                                    )}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <p>
                        Review the proposal in organization billing. Approval
                        requires resolved commercial choices and records your
                        reason above; it does not activate collections or
                        recurring debit.
                      </p>
                      <label>
                        Reason for commercial approval
                        <textarea
                          value={actionReasons.approval || ""}
                          onChange={(event) =>
                            setActionReasons((current) => ({
                              ...current,
                              approval: event.target.value,
                            }))
                          }
                          minLength={10}
                          maxLength={500}
                          required
                          disabled={busy || !!pendingChange}
                        />
                      </label>
                      <button
                        className="secondary"
                        type="button"
                        disabled={
                          busy ||
                          !!pendingChange ||
                          (actionReasons.approval || "").trim().length < 10 ||
                          selected.policy.status === "approved"
                        }
                        onClick={approvePolicy}
                      >
                        Approve reviewed commercial policy
                      </button>
                    </section>
                  )}
                </dialog>
              )}
              <section hidden={panel !== "backups"} className="mera-panel">
                <h2>Backup readiness</h2>
                <p>
                  {data.backupConfiguration?.enabled
                    ? "Encrypted snapshots are scheduled. Check transfer status and run restore exercises regularly."
                    : "Backups are not enabled in this environment. Configure the schedule, retention and encryption key before enabling them."}
                </p>
                {!!data.backups?.length ? (
                  <>
                    <label>
                      Reason for retrying a failed transfer
                      <input
                        value={backupReason}
                        onChange={(e) => setBackupReason(e.target.value)}
                        maxLength={500}
                      />
                    </label>
                    <div
                      className="table-wrap"
                      role="region"
                      aria-label="Backup history table"
                      tabIndex={0}
                    >
                      <table>
                        <thead>
                          <tr>
                            <th>Snapshot time</th>
                            <th>Snapshot</th>
                            <th>Cloud transfer</th>
                            <th>Encryption</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.backups.map((backup: any) => (
                            <tr key={backup.id}>
                              <td>
                                {new Date(backup.created_at).toLocaleString()}
                              </td>
                              <td>{backup.status}</td>
                              <td>{backup.cloud_status}</td>
                              <td>
                                {backup.encrypted
                                  ? "Encrypted"
                                  : backup.status === "pruned"
                                    ? "Removed by retention policy"
                                    : "Not confirmed"}
                              </td>
                              <td>
                                {backup.cloud_status === "failed" && (
                                  <button
                                    className="secondary"
                                    disabled={
                                      busy ||
                                      !data.backupConfiguration?.enabled ||
                                      backupReason.trim().length < 10
                                    }
                                    onClick={() => retryBackup(backup.id)}
                                  >
                                    Retry upload
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <p>No backup runs recorded.</p>
                )}
              </section>
              <section hidden={panel !== "health"} className="mera-panel">
                <h2>Provider readiness</h2>
                {data.billingEnabled !== true && <p>Billing: off</p>}
                <p>
                  Production collections, settlements, withdrawals, email
                  delivery and the live Zidi connection require verified
                  provider access. No funds can move through these controls.
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {(data.blockedCapabilities || []).map((cap: string) => (
                    <span className="status-pill" key={cap}>
                      {cap.replaceAll("_", " ")} · blocked
                    </span>
                  ))}
                </div>
              </section>
              <section hidden={panel !== "audit"} className="mera-panel">
                <h2>Operator audit</h2>
                <div
                  className="table-wrap"
                  role="region"
                  aria-label="Operator audit table"
                  tabIndex={0}
                >
                  <table>
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Action</th>
                        <th>Organization</th>
                        <th>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.audits || []).map((event: any) => (
                        <tr key={event.id}>
                          <td>{new Date(event.created_at).toLocaleString()}</td>
                          <td>{event.action.replaceAll("_", " ")}</td>
                          <td>
                            {data.organizations.find(
                              (o: any) => o.id === event.organization_id,
                            )?.name || "Platform"}
                          </td>
                          <td>
                            {typeof event.details?.reason === "string" &&
                            event.details.reason.trim()
                              ? event.details.reason
                              : "No reason recorded"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!data.audits?.length && <p>No operator activity recorded.</p>}
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
