import { Check, ChevronDown, Store } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
// @ts-expect-error Shared venue contract is plain JavaScript.
import * as venues from "../../../shared/mera-venues.js";
const { deriveVenueType, TYPE_DEFAULTS, LOCATION_COLORS } = venues;
export function LocationTag({ location }: { location: any }) {
  const settings = location.settings || location;
  const color = LOCATION_COLORS.includes(settings.colorTag)
    ? settings.colorTag
    : "forest";
  return (
    <span className="mw-location-tag">
      <span
        aria-hidden="true"
        className={`mw-location-dot mw-location-${color}`}
      />
      {settings.code || location.name?.slice(0, 3).toUpperCase()}
    </span>
  );
}

type Choice = { id: string; name: string; settings?: any };

function WorkspaceSwitcher({
  label,
  choices,
  value,
  disabled,
  onChange,
  logo,
}: {
  label: "Organization" | "Location";
  choices: Choice[];
  value: string;
  disabled?: boolean;
  onChange: (id: string) => void;
  logo?: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [failedLogo, setFailedLogo] = useState("");
  const current = choices.find((item) => item.id === value);
  const location = label === "Location";
  const options = choices.filter((item) =>
    `${item.name} ${item.settings?.code || ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );

  function show() {
    setQuery("");
    setActive(
      Math.max(
        0,
        choices.findIndex((item) => item.id === value),
      ),
    );
    setOpen(true);
  }
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function choose(item: Choice) {
    close();
    onChange(item.id);
  }

  useEffect(() => {
    if (!open) return;
    search.current?.focus({ preventScroll: true });
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  useEffect(() => {
    if (open)
      root.current
        ?.querySelector('[data-active="true"]')
        ?.scrollIntoView?.({ block: "nearest" });
  }, [active, open, query]);

  return (
    <div
      className="mw-location-switcher"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={trigger}
        className="mw-switch-trigger"
        type="button"
        disabled={disabled || !choices.length}
        aria-label={current ? `${label}: ${current.name}` : label}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show();
          }
        }}
      >
        {location ? (
          current && <LocationTag location={current} />
        ) : logo && failedLogo !== logo ? (
          <img src={logo} alt="" onError={() => setFailedLogo(logo)} />
        ) : (
          <Store size={18} aria-hidden="true" />
        )}
        <span className="mw-switch-value">
          <span>{label}</span>
          <strong>{current?.name || `Choose ${label.toLowerCase()}`}</strong>
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="mw-location-options">
          <input
            ref={search}
            role="combobox"
            aria-label={`Search ${label.toLowerCase()}s`}
            placeholder={`Search ${label.toLowerCase()}s`}
            aria-expanded="true"
            aria-controls={id}
            aria-autocomplete="list"
            aria-activedescendant={
              options[active] ? id + "-" + active : undefined
            }
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || !options.length) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const change = event.key === "ArrowDown" ? 1 : -1;
                setActive((active + change + options.length) % options.length);
              } else if (event.key === "Enter" && options[active]) {
                event.preventDefault();
                choose(options[active]);
              }
            }}
          />
          {!options.length && (
            <p role="status">No matching {label.toLowerCase()}s</p>
          )}
          <div role="listbox" aria-label={label + " options"} id={id}>
            {options.map((item, index) => (
              <div
                role="option"
                id={id + "-" + index}
                data-value={item.id}
                key={item.id}
                aria-selected={item.id === value}
                data-active={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(item)}
              >
                {location && item.id !== "all-locations" && (
                  <LocationTag location={item} />
                )}
                <span>
                  {item.name}
                  {location && (
                    <small>
                      {item.id === "all-locations"
                        ? "Organization overview"
                        : item.settings?.role === "stock_room"
                          ? "Central store"
                          : TYPE_DEFAULTS[deriveVenueType(item.settings)]
                              ?.label}
                    </small>
                  )}
                </span>
                {item.id === value && <Check size={16} aria-hidden="true" />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function OrganizationSwitcher(
  props: Omit<React.ComponentProps<typeof WorkspaceSwitcher>, "label">,
) {
  return <WorkspaceSwitcher {...props} label="Organization" />;
}

export default function LocationSwitcher({
  branches,
  value,
  allLocations,
  disabled,
  onChange,
  onAllLocations,
}: {
  branches: Choice[];
  value: string;
  allLocations: boolean;
  disabled?: boolean;
  onChange: (id: string) => void;
  onAllLocations: () => void;
}) {
  const allowAll =
    allLocations &&
    branches.filter((branch) => branch.settings?.role !== "stock_room")
      .length >= 2;
  return (
    <WorkspaceSwitcher
      label="Location"
      choices={
        allowAll
          ? [{ id: "all-locations", name: "All locations" }, ...branches]
          : branches
      }
      value={value}
      disabled={disabled}
      onChange={(id) =>
        id === "all-locations" ? onAllLocations() : onChange(id)
      }
    />
  );
}
