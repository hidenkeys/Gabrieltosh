import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { orderStatusLabel, paymentStatusLabel } from "./LiveOrderCard";

type Filters = {
  query: string;
  serviceQueue: string;
  unassigned: boolean;
  status: string;
  source: string;
  payment: string;
};

export default function OrderFilters({
  filters,
  onChange,
  channels,
}: {
  filters: Filters;
  onChange: (filters: Filters) => void;
  channels: { value: string; label: string }[];
}) {
  const [expanded, setExpanded] = useState(false);
  const count = [filters.status, filters.source, filters.payment].filter(
    Boolean,
  ).length;
  return (
    <div className="mw-order-filters">
      <input
        aria-label="Find orders"
        type="search"
        placeholder="Search"
        title="Search by order number, customer or staff"
        value={filters.query}
        onChange={(event) =>
          onChange({ ...filters, query: event.target.value })
        }
      />
      <select
        aria-label="Show orders"
        value={filters.serviceQueue}
        onChange={(event) =>
          onChange({
            ...filters,
            serviceQueue: event.target.value,
            unassigned: false,
          })
        }
      >
        <option value="all">All recent</option>
        <option value="active">Active</option>
        <option value="delayed">Delayed</option>
        <option value="mine">Mine</option>
        <option value="unassigned">No staff</option>
        <option value="ready">Ready</option>
      </select>
      <button
        type="button"
        className="secondary"
        aria-label={
          count ? `More order filters (${count} applied)` : "More order filters"
        }
        aria-expanded={expanded}
        aria-controls="mw-extra-filters"
        onClick={() => setExpanded(!expanded)}
      >
        <SlidersHorizontal size={17} aria-hidden="true" />
        <span>Filters</span>
        {count || null}
      </button>
      <div id="mw-extra-filters" className="mw-form" hidden={!expanded}>
        <label>
          Order status
          <select
            value={filters.status}
            onChange={(e) => onChange({ ...filters, status: e.target.value })}
          >
            <option value="">All states</option>
            {[
              "submitted",
              "accepted",
              "preparing",
              "ready",
              "collected",
              "completed",
              "rejected",
              "cancelled",
            ].map((status) => (
              <option key={status} value={status}>
                {orderStatusLabel(status)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Order channel
          <select
            value={filters.source}
            onChange={(e) => onChange({ ...filters, source: e.target.value })}
          >
            <option value="">All channels</option>
            {channels.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Payment state
          <select
            value={filters.payment}
            onChange={(e) => onChange({ ...filters, payment: e.target.value })}
          >
            <option value="">All payment states</option>
            {[
              "unpaid",
              "pending",
              "partially_paid",
              "paid",
              "partially_refunded",
              "refunded",
              "failed",
              "expired",
            ].map((state) => (
              <option key={state} value={state}>
                {paymentStatusLabel(state)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="secondary"
          type="button"
          onClick={() =>
            onChange({ ...filters, status: "", source: "", payment: "" })
          }
        >
          Clear extra filters
        </button>
      </div>
    </div>
  );
}
