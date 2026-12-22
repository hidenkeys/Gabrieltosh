import { Ellipsis } from "lucide-react";
import { useEffect, useRef, useState } from "react";
export function showBranchPicker(branchCount: number, branchPinned: boolean) {
  return branchCount > 1 && !branchPinned;
}
export function GuestServiceTabs({
  tab,
  onChange,
  tableKnown,
  tableService,
  visit,
  reservations,
  compact = false,
}: {
  tab: string;
  onChange: (tab: string) => void;
  tableKnown: boolean;
  tableService: boolean;
  visit: boolean;
  reservations: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const choose = (value: string) => {
    setOpen(false);
    onChange(value);
    trigger.current?.focus();
  };
  const tabs = [
    ["menu", "Menu"],
    ["track", "Your order"],
    ...(!tableKnown && (tableService || visit)
      ? [["visit", visit ? "Your table" : "Join a table"]]
      : []),
  ];
  const actions = [
    ...(compact ? tabs.slice(1) : []),
    ["help", "Ask for help"],
    ...(reservations ? [["reserve", "Reserve a table"]] : []),
  ];
  useEffect(() => {
    if (!open) return;
    root.current
      ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
      ?.focus();
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <nav className="mc-tabs" aria-label="Customer services">
      {!compact &&
        tabs.map(([value, label]) => (
          <button
            key={value}
            aria-pressed={tab === value}
            onClick={() => onChange(value)}
          >
            {label}
          </button>
        ))}
      <div
        className="mc-more"
        ref={root}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node))
            setOpen(false);
        }}
      >
        <button
          ref={trigger}
          aria-label="More"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls="mc-more-menu"
          aria-pressed={tab === "help" || tab === "reserve"}
          onClick={() => setOpen((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
            }
          }}
        >
          {compact ? <Ellipsis aria-hidden="true" /> : "More"}
        </button>
        {open && (
          <div
            id="mc-more-menu"
            role="menu"
            aria-label="More guest services"
            onKeyDown={(e) => {
              const items = Array.from(
                e.currentTarget.querySelectorAll<HTMLButtonElement>(
                  '[role="menuitem"]',
                ),
              );
              const index = items.indexOf(
                document.activeElement as HTMLButtonElement,
              );
              if (e.key === "Escape") {
                e.preventDefault();
                setOpen(false);
                trigger.current?.focus();
              }
              if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
                e.preventDefault();
                items[
                  e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? items.length - 1
                      : (index +
                          (e.key === "ArrowUp" ? -1 : 1) +
                          items.length) %
                        items.length
                ]?.focus();
              }
            }}
          >
            {actions.map(([value, label]) => (
              <button key={value} role="menuitem" onClick={() => choose(value)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
