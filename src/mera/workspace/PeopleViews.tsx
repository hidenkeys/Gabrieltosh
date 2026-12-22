import { useState, type ReactNode } from "react";

export default function PeopleViews({
  staff,
  roles,
}: {
  staff: ReactNode;
  roles: ReactNode;
}) {
  const [showRoles, setShowRoles] = useState(false);
  return (
    <>
      <nav className="mw-task-navigation" aria-label="People tools">
        <button
          type="button"
          className={showRoles ? "secondary" : "primary"}
          aria-pressed={!showRoles}
          onClick={() => setShowRoles(false)}
        >
          Staff
        </button>
        <button
          type="button"
          className={showRoles ? "primary" : "secondary"}
          aria-pressed={showRoles}
          onClick={() => setShowRoles(true)}
        >
          Invitations & roles
        </button>
      </nav>
      {/* Keep both editors mounted so a view change preserves pending writes and drafts. */}
      <div hidden={showRoles}>{staff}</div>
      <div hidden={!showRoles}>{roles}</div>
    </>
  );
}
