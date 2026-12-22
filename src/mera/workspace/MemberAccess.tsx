import React, { useEffect, useRef, useState } from "react";
import { Combobox } from "../ui/Combobox";
import Switch from "../ui/Switch";
import { workspaceApi } from "./api";
import { permissionLabel } from "./accessPresentation";
import { hasAccessWrite } from "./accessWriteJournal";
import {
  AccessOperationBoundary,
  useAccessOperations,
} from "./AccessOperationRecovery";
import { DataRegion, Disclosure, ReadState } from "../ui/OperationalPrimitives";

type Props = {
  organizationId: string;
  branchId: string;
  branches: { id: string; name: string }[];
  userId: string;
  canManage: boolean;
  disabled: boolean;
  save: (
    path: string,
    method: string,
    body: any,
    message: string,
  ) => Promise<any>;
};
const roleNames: Record<string, string> = {
  owner: "Owner",
  organization_admin: "Organization administrator",
  branch_manager: "Branch manager",
  cashier: "Cashier",
  waiter: "Waiter",
  kitchen: "Kitchen",
  bar: "Bar",
  front_desk: "Front desk",
  stock_controller: "Stock controller",
  reports_only: "Reports only",
  area_manager: "Area manager",
  finance: "Finance",
  central_stock: "Central stock",
};
export default function MemberAccess(props: Props) {
  return (
    <AccessOperationBoundary
      actorId={props.userId}
      organizationId={props.organizationId}
      canManage={props.canManage}
      disabled={props.disabled}
      save={props.save}
    >
      <ScopedMembers
        key={JSON.stringify([
          props.organizationId,
          props.branchId,
          props.userId,
        ])}
        {...props}
      />
    </AccessOperationBoundary>
  );
}
function ScopedMembers({
  organizationId,
  branchId,
  branches,
  userId,
  canManage,
  disabled,
  save,
}: Props) {
  const access = useAccessOperations();
  const base = `/organizations/${encodeURIComponent(organizationId)}/members`;
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [denied, setDenied] = useState(false),
    [unknown, setUnknown] = useState(() =>
      hasAccessWrite(userId, organizationId),
    );
  const [busy, setBusy] = useState(false),
    [search, setSearch] = useState("");
  const [draft, setDraft] = useState<any>(null);
  const [review, setReview] = useState<string | null>(null);
  const alive = useRef(false),
    generation = useRef(0),
    write = useRef(false);
  const authority = useRef(canManage);
  authority.current = canManage;
  const deniedRef = useRef(false),
    unknownRef = useRef(false);
  const reviewTrigger = useRef<HTMLButtonElement | null>(null);
  const reviewPanel = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (review) {
      reviewPanel.current?.focus({ preventScroll: true });
      reviewPanel.current?.scrollIntoView?.({ block: "nearest" });
    }
  }, [review]);
  const clearAccess = () => {
    access.deny();
    deniedRef.current = true;
    generation.current++;
    setDenied(true);
    setMembers([]);
    setReview(null);
    setSearch("");
    setError("");
    setLoading(false);
  };
  const read = async (signal?: AbortSignal) => {
    if (!authority.current || deniedRef.current) return;
    const version = ++generation.current;
    setLoading(true);
    setError("");
    try {
      const result = await workspaceApi(base, "GET", undefined, signal);
      if (
        !alive.current ||
        signal?.aborted ||
        generation.current !== version ||
        !authority.current ||
        deniedRef.current
      )
        return;
      const rows = Array.isArray(result) ? result : result?.members;
      if (
        !Array.isArray(rows) ||
        rows.some(
          (row: any) =>
            !row ||
            typeof row.id !== "string" ||
            typeof row.userId !== "string" ||
            typeof row.active !== "boolean" ||
            !Array.isArray(row.branchIds),
        )
      )
        throw Error("Invalid member response");
      setMembers(rows);
    } catch (failure: any) {
      if (!alive.current || signal?.aborted || generation.current !== version)
        return;
      if ([401, 403, 404].includes(failure.status)) clearAccess();
      else
        setError(
          "Staff access records could not be loaded. Try again before making changes.",
        );
    } finally {
      if (alive.current && !signal?.aborted && generation.current === version)
        setLoading(false);
    }
  };
  useEffect(() => {
    alive.current = true;
    const controller = new AbortController();
    void read(controller.signal);
    return () => {
      alive.current = false;
      generation.current++;
      controller.abort();
    };
  }, [base]);
  useEffect(() => {
    if (!canManage) clearAccess();
  }, [canManage]);
  const change = async (member: any, assignment?: any) => {
    if (
      write.current ||
      unknownRef.current ||
      deniedRef.current ||
      !authority.current ||
      disabled ||
      loading ||
      error ||
      member.userId === userId
    )
      return;
    if (!access.canStart()) {
      unknownRef.current = true;
      setUnknown(true);
      return;
    }
    write.current = true;
    setBusy(true);
    setError("");
    try {
      await access.execute(
        `${base}/${encodeURIComponent(member.id)}`,
        "PATCH",
        assignment || { active: !member.active },
        assignment
          ? "Staff access updated."
          : member.active
            ? "Membership suspended."
            : "Membership restored.",
      );
      if (!alive.current || !authority.current || deniedRef.current) return;
      setReview(null);
      await read();
    } catch (failure: any) {
      if (!alive.current) return;
      if ([401, 403, 404].includes(failure.status)) clearAccess();
      else {
        if (!failure.status || failure.status >= 500) {
          unknownRef.current = true;
          setUnknown(true);
        }
        setError(
          failure.message ||
            "Access change could not be confirmed. Review the original request before continuing.",
        );
      }
    } finally {
      write.current = false;
      if (alive.current) setBusy(false);
    }
  };
  useEffect(() => {
    if (access.denied) clearAccess();
  }, [access.denied]);
  useEffect(() => {
    if (!access.revision || !authority.current || deniedRef.current) return;
    unknownRef.current = false;
    setUnknown(false);
    if (access.resolution?.operation === "membership_update") {
      setReview(null);
      void read();
    }
  }, [access.revision]);
  const paused =
    unknown || access.blocked || hasAccessWrite(userId, organizationId);
  if (!canManage || denied)
    return (
      <section className="mw-card">
        <h2>Staff access</h2>
        <p role="alert">
          Staff access needs checking. Refresh the workspace or sign in again
          before continuing.
        </p>
      </section>
    );
  const query = search.trim().toLocaleLowerCase();
  const rows = members.filter(
    (member) =>
      !query ||
      `${member.name || "Staff member"} ${roleNames[member.role] || "Custom role"}`
        .toLocaleLowerCase()
        .includes(query),
  );
  const scope = (member: any) =>
    Object.keys(member.branchRoles || {}).length
      ? [
          ...new Set<string>([
            ...(member.organizationWide
              ? branches.map((b) => b.id)
              : member.branchIds),
            ...Object.keys(member.branchRoles),
          ]),
        ]
          .map(
            (id) =>
              `${branches.find((b) => b.id === id)?.name || "Other location"}: ${roleNames[member.branchRoles[id]?.role || member.role] || "Custom role"}`,
          )
          .join(", ")
      : member.organizationWide === true
        ? "All organization branches"
        : member.branchIds.length
          ? member.branchIds
              .map(
                (id: string) =>
                  branches.find((branch) => branch.id === id)?.name ||
                  "Other branch",
              )
              .join(", ")
          : "No branch access";
  return (
    <section className="mw-card mw-member-access">
      <header className="mw-member-heading">
        <div>
          <h2>Staff access</h2>
        </div>
        <button
          className="secondary"
          type="button"
          disabled={busy || loading}
          onClick={() => void read()}
        >
          Refresh staff
        </button>
      </header>

      {loading && <ReadState kind="loading" title="Loading staff access…" />}
      {error && (
        <ReadState
          kind="error"
          title={error}
          retry={() => void read()}
          retryLabel="Retry loading staff"
          pending={loading || busy}
        />
      )}
      {!loading && !error && !members.length && (
        <ReadState kind="empty" title="No staff records returned." />
      )}
      {!!members.length && (
        <>
          <label className="mw-member-search">
            Find a staff member
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or role"
            />
          </label>
          <p className="mw-member-count">
            {rows.length} of {members.length} staff records
            {loading || error ? " · Previously loaded records" : ""}
          </p>
          {!rows.length ? (
            <p>No staff match this search.</p>
          ) : (
            <DataRegion label="Organization staff access">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Locations</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((member) => (
                    <tr key={member.id}>
                      <th scope="row">
                        {member.name?.trim() || "Staff member"}
                        {member.userId === userId && (
                          <small> Your account</small>
                        )}
                      </th>
                      <td data-label="Role">
                        {roleNames[member.role] || "Custom role"}
                      </td>
                      <td data-label="Locations">{scope(member)}</td>
                      <td data-label="Status">
                        <span className="mw-pill" data-active={member.active}>
                          {member.active ? "Active" : "Suspended"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="secondary"
                          type="button"
                          aria-label={`Review ${member.name?.trim() || "staff member"}`}
                          aria-expanded={review === member.id}
                          disabled={busy}
                          onClick={(event) => {
                            reviewTrigger.current = event.currentTarget;
                            setDraft(null);
                            setReview(review === member.id ? null : member.id);
                          }}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataRegion>
          )}
        </>
      )}
      {members
        .filter((member) => member.id === review)
        .map((member) => (
          <section
            className="mw-member-review"
            tabIndex={-1}
            ref={reviewPanel}
            key={member.id}
            aria-label="Reviewed staff access"
          >
            <h3>{member.name?.trim() || "Staff member"}</h3>
            <p>
              {roleNames[member.role] || "Custom role"} · {scope(member)} ·{" "}
              {member.active ? "Active" : "Suspended"}
            </p>
            <Disclosure summary="View granted permissions">
              <ul>
                {(Array.isArray(member.permissions)
                  ? member.permissions
                  : []
                ).map((permission: string) => (
                  <li key={permission}>{permissionLabel(permission)}</li>
                ))}
              </ul>
            </Disclosure>
            <p>
              {member.active
                ? "Suspending access prevents this person from using the organization workspace. It does not delete their historical orders or activity."
                : "Restoring access reactivates this membership with its existing role and branch access."}
            </p>
            {member.userId === userId ? (
              <p>You cannot change your own access here.</p>
            ) : (
              <button
                type="button"
                className="secondary"
                disabled={disabled || busy || loading || !!error || paused}
                onClick={() => void change(member)}
              >
                {busy
                  ? "Updating access…"
                  : member.active
                    ? "Confirm suspend access"
                    : "Confirm restore access"}
              </button>
            )}
            {member.userId !== userId && (
              <>
                <button
                  type="button"
                  className="secondary"
                  disabled={disabled || busy || loading || !!error || paused}
                  onClick={() =>
                    setDraft({
                      role: member.role,
                      version: member.version,
                      branchIds: [...member.branchIds],
                      organizationWide: member.organizationWide === true,
                      branch_roles: structuredClone(member.branchRoles || {}),
                    })
                  }
                >
                  Edit role and locations
                </button>
                {draft && (
                  <fieldset
                    disabled={disabled || busy || loading || !!error || paused}
                  >
                    <legend>Edit staff access</legend>
                    <Combobox
                      label="Staff role"
                      value={draft.role}
                      options={[
                        ...new Set([...Object.keys(roleNames), member.role]),
                      ].map((value) => ({
                        value,
                        label: roleNames[value] || "Current custom role",
                      }))}
                      onChange={(role) => setDraft({ ...draft, role })}
                    />
                    <Switch
                      label="All organization locations"
                      checked={draft.organizationWide}
                      onChange={(organizationWide) =>
                        setDraft({ ...draft, organizationWide })
                      }
                    />
                    {branches.map((branch) => (
                      <fieldset key={branch.id}>
                        <legend>{branch.name}</legend>
                        <Switch
                          label={`Access to ${branch.name}`}
                          checked={
                            draft.organizationWide ||
                            draft.branchIds.includes(branch.id) ||
                            !!draft.branch_roles[branch.id]
                          }
                          disabled={draft.organizationWide}
                          onChange={(checked) => {
                            const branch_roles = { ...draft.branch_roles };
                            if (!checked) delete branch_roles[branch.id];
                            setDraft({
                              ...draft,
                              branch_roles,
                              branchIds: checked
                                ? [...new Set([...draft.branchIds, branch.id])]
                                : draft.branchIds.filter(
                                    (id: string) => id !== branch.id,
                                  ),
                            });
                          }}
                        />
                        {(draft.organizationWide ||
                          draft.branchIds.includes(branch.id) ||
                          draft.branch_roles[branch.id]) && (
                          <Combobox
                            label={`Role at ${branch.name}`}
                            value={
                              draft.branch_roles[branch.id]?.role || "inherit"
                            }
                            options={[
                              { value: "inherit", label: "Use staff role" },
                              ...Object.keys(roleNames).map((value) => ({
                                value,
                                label: roleNames[value],
                              })),
                            ]}
                            onChange={(role) => {
                              const branch_roles = { ...draft.branch_roles };
                              if (role === "inherit")
                                delete branch_roles[branch.id];
                              else branch_roles[branch.id] = { role };
                              setDraft({ ...draft, branch_roles });
                            }}
                          />
                        )}
                      </fieldset>
                    ))}
                    <button
                      type="button"
                      onClick={() => void change(member, draft)}
                    >
                      Save role and locations
                    </button>
                    <button type="button" onClick={() => setDraft(null)}>
                      Cancel editing
                    </button>
                  </fieldset>
                )}
              </>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setReview(null);
                reviewTrigger.current?.focus();
              }}
            >
              Close review
            </button>
          </section>
        ))}
    </section>
  );
}
