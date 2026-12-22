import { useMoney } from "../ui/Currency";
import ItemContents from "../customer/ItemContents";
import { useId, useState, type ReactNode } from "react";

export const orderStatusLabel = (value: string) =>
  (
    ({
      submitted: "New order",
      accepted: "Accepted",
      preparing: "Preparing",
      ready: "Ready for service",
      collected: "Collected",
      completed: "Completed",
      rejected: "Rejected",
      cancelled: "Cancelled",
    }) as Record<string, string>
  )[value] || "Status unavailable";
export const paymentStatusLabel = (value: string) =>
  (
    ({
      unpaid: "Unpaid",
      pending: "Awaiting confirmation",
      partially_paid: "Partly paid",
      paid: "Paid",
      partially_refunded: "Partly refunded",
      refunded: "Refunded",
      failed: "Payment failed",
      expired: "Payment expired",
    }) as Record<string, string>
  )[value] || "Payment status unavailable";
const readable = (value: unknown) => {
  if (value === "customer_qr") return "Customer QR";
  const text = String(value || "Not recorded").replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const placed = (value: unknown, zone?: string) => {
  const date = new Date(String(value || ""));
  if (!Number.isFinite(date.getTime())) return "Time unavailable";
  try {
    return (
      date.toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        ...(zone ? { timeZone: zone } : {}),
      }) + (zone ? ` · ${zone}` : " · device time")
    );
  } catch {
    return date.toISOString() + " · UTC";
  }
};
export default function LiveOrderCard({
  order,
  timeZone,
  children,
  actions,
  hidden = false,
}: {
  order: any;
  timeZone?: string;
  children: ReactNode;
  actions: ReactNode;
  hidden?: boolean;
}) {
  const formatMoney = useMoney();
  const [expanded, setExpanded] = useState(false);
  const detailId = useId();
  const items = Array.isArray(order.items) ? order.items : [];
  const summary = items
    .slice(0, 2)
    .map((item: any) =>
      [
        Number.isSafeInteger(item.quantity) && item.quantity + " ×",
        item.name || item.productName || "Item",
      ]
        .filter(Boolean)
        .join(" "),
    )
    .join(", ");
  return (
    <article
      hidden={hidden}
      className="mw-live-order"
      aria-label={`Order ${order.reference || "reference unavailable"}`}
    >
      <div className="mw-order-summary">
        <header>
          <h3>{order.reference || "Reference unavailable"}</h3>
          <span>{order.tableName || readable(order.fulfillment)}</span>
        </header>
        <div className="mw-order-items">
          <span>
            {summary || "No items listed"}
            {items.length > 2 && ` +${items.length - 2} more`}
          </span>
          {order.displayName && <small>{order.displayName}</small>}
        </div>
        <dl>
          <dt className="mw-visually-hidden">Total</dt>
          <dd>
            {Number.isSafeInteger(order.total)
              ? formatMoney(order.total)
              : "Unavailable"}
          </dd>
          <dt className="mw-visually-hidden">Payment</dt>
          <dd>{paymentStatusLabel(order.paymentStatus)}</dd>
        </dl>
        <span className="mw-pill" data-status={order.status}>
          {orderStatusLabel(order.status)}
        </span>
        <div className="mw-live-order-actions">{actions}</div>
        <button
          type="button"
          className="text-button"
          aria-expanded={expanded}
          aria-controls={detailId}
          aria-label={`Order details for ${order.reference || "this order"}`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Hide details" : "Details"}
        </button>
      </div>
      <div id={detailId} hidden={!expanded} className="mw-order-detail">
        <dl className="mw-live-order-facts">
          <div>
            <dt>Handler</dt>
            <dd>
              {order.handlerName ||
                (order.handlerId || order.assignedTo
                  ? "Staff name unavailable"
                  : "Unassigned")}
            </dd>
          </div>
          <div>
            <dt>Placed</dt>
            <dd>{placed(order.createdAt, timeZone)}</dd>
          </div>
          <div>
            <dt>Channel</dt>
            <dd>{readable(order.source)}</dd>
          </div>
          <div>
            <dt>Service</dt>
            <dd>{readable(order.fulfillment)}</dd>
          </div>
        </dl>
        {items
          .filter((item: any) => item.components?.length)
          .map((item: any, i: number) => (
            <div key={i}>
              <strong>{item.name}</strong>
              <ItemContents item={item} />
            </div>
          ))}
        {children}
      </div>
    </article>
  );
}
