import { useState } from "react";
type Row = { name: string; quantity: number; value: number };
export default function ProductRanking({
  rows,
  format,
}: {
  rows: Row[];
  format: (n: number) => string;
}) {
  const [metric, setMetric] = useState<"quantity" | "value">("quantity");
  const ranked = [...rows].sort((a, b) => b[metric] - a[metric]).slice(0, 5);
  const peak = ranked[0][metric];
  return (
    <section className="mera-ranking" aria-label="Product comparison">
      <div className="mera-tools">
        <strong>Top {ranked.length} by</strong>
        <button
          type="button"
          aria-pressed={metric === "quantity"}
          onClick={() => setMetric("quantity")}
        >
          Units
        </button>
        <button
          type="button"
          aria-pressed={metric === "value"}
          onClick={() => setMetric("value")}
        >
          Item value
        </button>
      </div>
      <ol aria-live="polite">
        {ranked.map((row, i) => (
          <li key={i}>
            <span>{row.name}</span>
            <strong>
              {metric === "quantity" ? row.quantity : format(row.value)}
            </strong>
            {peak > 0 && row[metric] >= 0 && (
              <div aria-hidden="true">
                <i style={{ width: (100 * row[metric]) / peak + "%" }} />
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
