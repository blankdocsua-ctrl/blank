"use client";

import type { CSSProperties } from "react";
import { AnimatedNumber, Delta, Sparkline } from "./ui";
import { formatPercent } from "@/lib/admin/format";
import type { Totals } from "@/lib/admin/selectors";

type Spark = {
  views: number[];
  visits: number[];
  pagesPerVisit: number[];
  countries: number[];
  documentShare: number[];
};

type Props = {
  totals: Totals;
  previous: Totals;
  spark: Spark;
};

function PointsDelta({ current, previous }: { current: number; previous: number }) {
  const diff = current - previous;
  const positive = diff >= 0;
  return (
    <span className={`admin-delta ${positive ? "is-up" : "is-down"}`}>
      {positive ? "+" : ""}{new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 1 }).format(diff)} п.п.
    </span>
  );
}

export function KpiGrid({ totals, previous, spark }: Props) {
  const cards = [
    {
      key: "visits",
      label: "Візити",
      value: <AnimatedNumber value={totals.visits} />,
      delta: <Delta current={totals.visits} previous={previous.visits} />,
      spark: <Sparkline values={spark.visits} color="var(--admin-blue)" />,
      note: "сесії за період",
    },
    {
      key: "views",
      label: "Перегляди",
      value: <AnimatedNumber value={totals.views} />,
      delta: <Delta current={totals.views} previous={previous.views} />,
      spark: <Sparkline values={spark.views} color="var(--admin-violet)" />,
      note: "переглянуті сторінки",
    },
    {
      key: "depth",
      label: "Сторінок на візит",
      value: <AnimatedNumber value={totals.pagesPerVisit} digits={2} />,
      delta: <Delta current={totals.pagesPerVisit} previous={previous.pagesPerVisit} />,
      spark: <Sparkline values={spark.pagesPerVisit} color="var(--admin-emerald)" />,
      note: "глибина перегляду",
    },
    {
      key: "countries",
      label: "Країни",
      value: <AnimatedNumber value={totals.countries} />,
      delta: <Delta current={totals.countries} previous={previous.countries} />,
      spark: <Sparkline values={spark.countries} color="var(--admin-amber)" />,
      note: "звідки заходили",
    },
    {
      key: "documents",
      label: "Документи",
      value: <><AnimatedNumber value={totals.documentShare} digits={0} /><span className="admin-kpi-unit">%</span></>,
      delta: <PointsDelta current={totals.documentShare} previous={previous.documentShare} />,
      spark: <Sparkline values={spark.documentShare} color="var(--admin-magenta)" />,
      note: `${formatPercent(totals.toolsShare)} — інструменти`,
    },
  ];

  return (
    <div className="admin-kpi-grid" aria-label="Ключові показники">
      {cards.map((card, index) => (
        <article
          key={card.key}
          className="admin-kpi-card"
          style={{ "--delay": `${index * 70}ms` } as CSSProperties}
        >
          <div className="admin-kpi-top">
            <h3>{card.label}</h3>
            {card.delta}
          </div>
          <p className="admin-kpi-value">{card.value}</p>
          <p className="admin-kpi-note">{card.note}</p>
          <div className="admin-kpi-spark">{card.spark}</div>
        </article>
      ))}
    </div>
  );
}
