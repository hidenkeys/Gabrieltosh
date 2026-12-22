import { useEffect, useState } from "react";
import TradingTrend, { type TrendLocation } from "./TradingTrend";
import { workspaceApi } from "./api";

type Props = { organizationId: string; branchId: string; date: string };

// The trading date comes from the branch report, even when the device is in another zone.
export default function LocationTrend({
  organizationId,
  branchId,
  date,
}: Props) {
  const [location, setLocation] = useState<TrendLocation | null>(null);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const start = new Date(date + "T12:00:00Z");
    start.setUTCDate(start.getUTCDate() - 6);
    const query = new URLSearchParams({
      from: start.toISOString().slice(0, 10),
      to: date,
      branchIds: branchId,
    });
    setLocation(null);
    setFailed(false);
    workspaceApi<{ branches: TrendLocation[] }>(
      `/organizations/${encodeURIComponent(organizationId)}/overview?${query}`,
      "GET",
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        const branch = result.branches.find((b) => b.id === branchId);
        const days = branch?.series;
        if (
          !branch ||
          !Array.isArray(days) ||
          !days.length ||
          days.some(
            (day) => !Number.isFinite(Date.parse(day.date + "T12:00:00Z")),
          )
        )
          throw new Error("Daily figures unavailable");
        setLocation(branch);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [organizationId, branchId, date, revision]);
  return (
    <section className="mw-card mw-location-trend">
      <h2>Last 7 trading days</h2>
      {failed ? (
        <p role="status">
          Daily figures are unavailable.{" "}
          <button
            className="text-button"
            type="button"
            onClick={() => setRevision((n) => n + 1)}
          >
            Retry trend
          </button>
        </p>
      ) : location ? (
        <TradingTrend branches={[location]} singleLocation />
      ) : (
        <p role="status">Loading daily figures…</p>
      )}
    </section>
  );
}
