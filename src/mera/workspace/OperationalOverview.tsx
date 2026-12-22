import { useMoney } from "../ui/Currency";
import { useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import ProductRanking from "../ui/ProductRanking";
import {
  serviceState,
  overviewTime,
  overviewText,
} from "./overviewPresentation";
import { orderStatusLabel } from "./LiveOrderCard";
import { DataRegion } from "../ui/OperationalPrimitives";
import OverviewAttention from "./OverviewAttention";
import OverviewActivity from "./OverviewActivity";
import LocationTrend from "./LocationTrend";

import ReportDetails, {
  averageOrderValue,
  businessDateLabel,
  productRows,
} from "./ReportDetails";
import ReportExplorer from "./ReportExplorer";

export default function OperationalOverview({
  data,
  orders,
  base,
  disabled,
  canCreate,
  canViewOrders,
  onNavigate,
  canNavigate = () => false,
  canViewAudit = false,
  canViewShifts = false,
  staff = [],
  onExportDate,
  onReviewOrders,
  onReviewSection,
  trendScope,
  stale = false,
}: {
  data: any;
  orders?: any[];
  base: string;
  disabled: boolean;
  canCreate: boolean;
  canViewOrders: boolean;
  onNavigate: (id: string) => void;
  canNavigate?: (id: string) => boolean;
  canViewAudit?: boolean;
  canViewShifts?: boolean;
  staff?: { id: string; name: string }[];
  onExportDate?: (date: string) => void;
  onReviewOrders?: (
    reference?: string,
    queue?: "all" | "active" | "delayed",
  ) => void;
  onReviewSection?: (section: string, recordId?: string) => void;
  trendScope?: { organizationId: string; branchId: string };
  stale?: boolean;
}) {
  const format = useMoney();
  const money = (value: any) =>
    Number.isSafeInteger(value)
      ? format(value)
      : value === null
        ? "Not available"
        : "Unavailable";
  const [stage, setStage] = useState("");
  const [showReport, setShowReport] = useState(false);
  const report =
      data.report &&
      typeof data.report === "object" &&
      !Array.isArray(data.report)
        ? data.report
        : {},
    flow = ["submitted", "accepted", "preparing", "ready"],
    available = canViewOrders && Array.isArray(orders),
    loaded = Array.isArray(orders) ? orders : [],
    active = available
      ? loaded.filter(
          (order) => serviceState(order, data.serverTime) === "active",
        )
      : [],
    expired = available
      ? loaded.filter(
          (order) => serviceState(order, data.serverTime) === "expired",
        )
      : [],
    uncertain =
      available &&
      loaded.some(
        (order) => serviceState(order, data.serverTime) === "unavailable",
      );
  const average = averageOrderValue(report);
  const products = productRows(report.products);
  const filteredOrders =
    stage && !uncertain ? active.filter((o) => o.status === stage) : active;
  return (
    <div className="mw-overview">
      {stale && (
        <p role="status" className="mw-note">
          Showing previously loaded records. Refresh the workspace to confirm
          current service and totals.
        </p>
      )}
      <div className="mw-overview-toolbar">
        <p>
          <strong>{businessDateLabel(report.date)}</strong>
          <span>
            Branch trading day
            {typeof data.branch?.timezone === "string"
              ? ` · ${data.branch.timezone}`
              : ""}
          </span>
        </p>
        <div className="mw-actions">
          {canNavigate("organization") && (
            <button
              type="button"
              className="secondary"
              onClick={() => onNavigate("organization")}
            >
              All locations
            </button>
          )}
          <button
            type="button"
            className="secondary"
            aria-controls="mw-date-report"
            aria-expanded={showReport}
            onClick={() => setShowReport((open) => !open)}
          >
            <CalendarDays size={16} aria-hidden="true" />
            Reports by date
          </button>
          {canViewOrders && (
            <button
              className="secondary"
              onClick={() =>
                onReviewOrders
                  ? onReviewOrders(undefined, "all")
                  : onNavigate("orders")
              }
            >
              View orders
            </button>
          )}
          {canCreate && (
            <button
              className="primary"
              disabled={disabled}
              onClick={() => onNavigate("counter")}
            >
              <Plus size={16} aria-hidden="true" /> New order
            </button>
          )}
        </div>
      </div>
      <div id="mw-date-report" hidden={!showReport}>
        <ReportExplorer
          base={base}
          disabled={disabled}
          initialDate={report.date}
          onExportDate={onExportDate}
        />
      </div>
      <div className="metric-grid mw-overview-metrics">
        {[
          ["Net sales", money(report.netSales), "Completed sales less returns"],
          [
            "Collections",
            money(report.collections),
            "Includes deposits received",
          ],
          [
            "Outstanding",
            money(report.outstanding),
            "Unpaid on today’s orders",
          ],
          [
            "Orders",
            Number.isSafeInteger(report.orders) && report.orders >= 0
              ? report.orders
              : "Unavailable",
            average === null
              ? "Orders placed this trading day"
              : `Average order value ${money(average)} excluding cancelled and rejected orders`,
          ],
        ].map(([label, value, note]) => (
          <section className="mw-card mw-stat" key={label}>
            <div>{label}</div>
            <strong>{value}</strong>
            <small>{note}</small>
            {label === "Outstanding" &&
              (canNavigate("payments") || canViewOrders) && (
                <button
                  className="text-button"
                  type="button"
                  onClick={() =>
                    onNavigate(canNavigate("payments") ? "payments" : "orders")
                  }
                >
                  {canNavigate("payments")
                    ? "View transactions"
                    : "Review orders"}
                </button>
              )}
          </section>
        ))}
      </div>
      <OverviewAttention
        data={data}
        canNavigate={canNavigate}
        onNavigate={onNavigate}
        onReviewSection={onReviewSection}
        onReviewOrders={
          onReviewOrders
            ? (reference) => onReviewOrders(reference, "delayed")
            : undefined
        }
      />
      <div className="mw-overview-columns">
        <section className="mw-card">
          <div className="mw-overview-section-heading">
            <h2>Service in progress</h2>
            <span>
              {available
                ? uncertain
                  ? "Service count needs checking"
                  : `${active.length} active`
                : "Order activity unavailable"}
            </span>
          </div>
          {available && (
            <div className="mw-flow">
              {flow.map((status) => (
                <button
                  type="button"
                  key={status}
                  className="mera-stage"
                  disabled={uncertain}
                  aria-pressed={stage === status}
                  onClick={() => setStage(stage === status ? "" : status)}
                >
                  <strong>
                    {uncertain
                      ? "Unavailable"
                      : active.filter((o) => o.status === status).length}
                  </strong>{" "}
                  <span>
                    {status === "submitted"
                      ? "New"
                      : status[0].toUpperCase() + status.slice(1)}
                  </span>
                </button>
              ))}
            </div>
          )}
          {available && !uncertain && stage && (
            <div className="mw-stage-filter">
              <p role="status">
                {filteredOrders.length} {stage === "submitted" ? "new" : stage}{" "}
                {filteredOrders.length === 1 ? "order" : "orders"}
              </p>
              <button
                type="button"
                className="text-button"
                onClick={() => setStage("")}
              >
                Clear stage filter
              </button>
            </div>
          )}
          {available && expired.length > 0 && (
            <p>
              {expired.length} expired{" "}
              {expired.length === 1 ? "order is" : "orders are"} excluded from
              current service. Review them in Orders if follow-up is needed.
            </p>
          )}
          {uncertain && (
            <p role="status">
              Some order hold details are unavailable. Current service counts
              cannot be confirmed.
            </p>
          )}
          {!available && (
            <p>
              {canViewOrders
                ? "Order records are unavailable. Refresh the workspace before reviewing service."
                : "Your account does not have access to order activity."}
            </p>
          )}
          {available && (
            <>
              {filteredOrders.length ? (
                <DataRegion
                  label="Current service orders"
                  className="mw-live-list"
                >
                  {filteredOrders
                    .slice(0, stage && !uncertain ? undefined : 5)
                    .map((o) => (
                      <article className="mw-service-record" key={o.id}>
                        <div>
                          <strong>
                            {overviewText(o.reference, "Reference unavailable")}
                          </strong>
                          <span>
                            {overviewText(
                              o.displayName,
                              "Customer name not recorded",
                            )}
                          </span>
                          {typeof o.tableName === "string" && o.tableName && (
                            <small>{o.tableName}</small>
                          )}
                          <small>
                            {overviewTime(o.createdAt, data.branch?.timezone)}
                          </small>
                        </div>
                        <div>
                          <strong>{money(o.total)}</strong>
                          <span>{orderStatusLabel(o.status)}</span>
                          <small>
                            Handler ·{" "}
                            {overviewText(
                              o.handlerName,
                              o.handlerId ? "Assigned staff" : "Unassigned",
                            )}
                          </small>
                        </div>
                        {onReviewOrders &&
                          typeof o.reference === "string" &&
                          o.reference.trim() && (
                            <button
                              type="button"
                              className="secondary"
                              aria-label={`Open ${o.reference}`}
                              onClick={() =>
                                onReviewOrders(o.reference, "active")
                              }
                            >
                              Open
                            </button>
                          )}
                      </article>
                    ))}
                </DataRegion>
              ) : (
                <p className="mw-empty">
                  {uncertain
                    ? "Current service needs checking."
                    : stage
                      ? "No orders at this stage."
                      : "No orders waiting. New orders will appear here."}
                </p>
              )}
              {(!stage || uncertain) && filteredOrders.length > 5 && (
                <p>{filteredOrders.length - 5} more active orders.</p>
              )}
              {onReviewOrders && (
                <button
                  className="secondary"
                  type="button"
                  onClick={() => onReviewOrders(undefined, "active")}
                >
                  View active orders
                </button>
              )}
            </>
          )}
        </section>
        <section className="mw-card">
          <h2>Payment breakdown</h2>
          {(!report.paymentMethods ||
            typeof report.paymentMethods !== "object" ||
            Array.isArray(report.paymentMethods)) && (
            <p>Payment-method breakdown is unavailable.</p>
          )}
          {Object.entries(
            report.paymentMethods &&
              typeof report.paymentMethods === "object" &&
              !Array.isArray(report.paymentMethods)
              ? report.paymentMethods
              : {},
          ).map(([method, amount]) => (
            <div className="mw-row" key={method}>
              <span>
                {(
                  {
                    cash: "Cash",
                    external_pos: "Card / POS",
                    external_transfer: "External transfer",
                    room_charge: "Room charge",
                  } as any
                )[method] || "Other recorded method"}
              </span>
              <b>{money(amount)}</b>
            </div>
          ))}
          <div className="mw-row">
            <strong>Total collections</strong>
            <strong>{money(report.collections)}</strong>
          </div>
          <p>
            Collections may include deposits and payments for earlier orders.
          </p>
        </section>
      </div>
      <div className="mw-overview-insights">
        {trendScope &&
          typeof report.date === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(report.date) &&
          Number.isFinite(Date.parse(report.date + "T12:00:00Z")) && (
            <LocationTrend
              key={JSON.stringify([
                trendScope.organizationId,
                trendScope.branchId,
                report.date,
                report.netSales,
                report.orders,
                report.grossSales,
                report.refunds,
              ])}
              {...trendScope}
              date={report.date}
            />
          )}
        {!!products?.length && (
          <section className="mw-card">
            <h2>Best sellers</h2>
            <ProductRanking rows={products} format={money} />
          </section>
        )}
      </div>
      <OverviewActivity
        audit={data.audit}
        shifts={data.shifts}
        staff={staff}
        canViewAudit={canViewAudit}
        canViewShifts={canViewShifts}
        allowedDestinations={[
          "onboarding",
          "menu",
          "orders",
          "payments",
          "reservations",
          "tables",
          "shifts",
          "printing",
        ].filter(canNavigate)}
        onNavigate={onNavigate}
        timezone={data.branch?.timezone}
      />
      <details className="mw-card">
        <summary>Sales, tax and product breakdown</summary>
        <ReportDetails report={report} />
      </details>
      <details className="mw-card">
        <summary>Order value and connection details</summary>
        <div className="mw-row">
          <span>Order value</span>
          <strong>{money(report.grossOrderValue ?? report.grossSales)}</strong>
        </div>
        <div className="mw-row">
          <span>Recognized sales before returns</span>
          <strong>{money(report.grossSales)}</strong>
        </div>
        {Object.entries(data.providers || {}).map(([name, state]: any) => (
          <div className="mw-row" key={name}>
            <span>{name}</span>
            <span>
              {typeof state === "string"
                ? state
                : state.state || state.status || "Not configured"}
            </span>
          </div>
        ))}
      </details>
    </div>
  );
}
