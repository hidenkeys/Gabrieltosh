import { useState, useRef, useEffect } from "react";
import { formatMoney } from "../../../shared/mera-money.js";
type Day = {
  date: string;
  netSales: number;
  grossSales: number;
  orders: number;
  refunds: number;
};
export type TrendLocation = {
  id: string;
  name: string;
  series?: Day[];
  currency: string;
};
const metrics = {
  netSales: "Net sales",
  grossSales: "Gross sales",
  orders: "Orders placed",
  refunds: "Refunds",
};
type Metric = keyof typeof metrics;
const label = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
export default function TradingTrend({
  branches,
  singleLocation = false,
}: {
  branches: TrendLocation[];
  singleLocation?: boolean;
}) {
  const [id, setId] = useState(""),
    [metric, setMetric] = useState<Metric>("netSales"),
    [index, setIndex] = useState(-1);
  const bars = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = bars.current;
    const active = track?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (track && active)
      track.scrollLeft +=
        active.getBoundingClientRect().left -
        track.getBoundingClientRect().left -
        (track.clientWidth - active.offsetWidth) / 2;
  }, [index, id, branches]);
  const branch = branches.find((b) => b.id === id) || branches[0];
  const days = branch?.series;
  if (!days?.length) return null;
  const selected = index < 0 || index >= days.length ? days.length - 1 : index;
  const current = days[selected],
    previous = days[selected - 1];
  const format = (value: number) =>
    metric === "orders" ? String(value) : formatMoney(value, branch.currency);
  const values = days.map((d) => d[metric]);
  if (!values.every(Number.isSafeInteger))
    return <p role="status">Daily figures are unavailable.</p>;
  const maximum = Math.max(0, ...values),
    minimum = Math.min(0, ...values),
    span = maximum - minimum || 1;
  const baseline = (maximum / span) * 100;
  return (
    <section className="mera-trend" aria-label="Trading day comparison">
      {!singleLocation && <h3>Daily performance</h3>}
      <div className="mera-tools">
        {!singleLocation && (
          <label>
            Location to analyse
            <select
              value={branch.id}
              onChange={(e) => {
                setId(e.target.value);
                setIndex(-1);
              }}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Measure
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as Metric)}
          >
            {Object.entries(metrics).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div role="status" className="mera-trend-value">
        <span>
          {label(current.date)} · {metrics[metric]}
        </span>
        <strong>{format(current[metric])}</strong>
        {previous ? (
          <span>
            {current[metric] === previous[metric]
              ? "Unchanged"
              : format(Math.abs(current[metric] - previous[metric])) +
                (current[metric] > previous[metric] ? " more" : " less")}{" "}
            than {label(previous.date)}
          </span>
        ) : days.length === 1 && !singleLocation ? (
          <span>Choose a week, month or custom range to compare days.</span>
        ) : null}
      </div>
      {days.length > 1 && (
        <>
          <div className="mera-trend-bars" ref={bars}>
            {days.map((d, i) => (
              <button
                key={d.date}
                tabIndex={selected === i ? 0 : -1}
                onKeyDown={(e) => {
                  const next = (
                    {
                      ArrowRight: i + 1,
                      ArrowLeft: i - 1,
                      Home: 0,
                      End: days.length - 1,
                    } as Record<string, number>
                  )[e.key];
                  if (next === undefined || !days[next]) return;
                  e.preventDefault();
                  setIndex(next);
                  (bars.current?.children[next] as HTMLElement)?.focus();
                }}
                type="button"
                aria-label={label(d.date) + ", " + format(d[metric])}
                aria-pressed={selected === i}
                onClick={() => setIndex(i)}
                title={label(d.date) + " · " + format(d[metric])}
              >
                <i
                  style={{
                    top: baseline - (Math.max(0, d[metric]) / span) * 100 + "%",
                    height: (Math.abs(d[metric]) / span) * 100 + "%",
                  }}
                />
                <span>{d.date.slice(-2)}</span>
              </button>
            ))}
          </div>
          <label>
            Inspect trading day
            <select
              value={selected}
              onChange={(e) => setIndex(Number(e.target.value))}
            >
              {days.map((d, i) => (
                <option key={d.date} value={i}>
                  {label(d.date)}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
    </section>
  );
}
