"use client";

import { useId, useMemo, useState, type PointerEvent } from "react";
import { formatDateFull, formatNumber } from "@/lib/admin/format";
import type { ChartType, Metric, Point } from "@/lib/admin/types";

type Props = {
  points: Point[];
  metric: Metric;
  chartType: ChartType;
  compare: boolean;
};

const WIDTH = 960;
const HEIGHT = 340;
const LEFT = 54;
const RIGHT = 22;
const TOP = 18;
const BOTTOM = 42;

function niceMax(value: number): number {
  if (value <= 0) return 4;
  const exponent = Math.floor(Math.log10(value));
  const base = Math.pow(10, exponent);
  const step = value / base <= 2 ? 2 : value / base <= 5 ? 5 : 10;
  return step * base;
}

export function TrendChart({ points, metric, chartType, compare }: Props) {
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const metricLabel = metric === "views" ? "Перегляди" : "Візити";

  const current = points.map((point) => (metric === "views" ? point.views : point.visits));
  const previous = points.map((point) => (metric === "views" ? point.previousViews : point.previousVisits));
  const max = niceMax(Math.max(1, ...current, ...(compare ? previous : [])));
  const plotWidth = WIDTH - LEFT - RIGHT;
  const plotHeight = HEIGHT - TOP - BOTTOM;
  const step = points.length > 1 ? plotWidth / (points.length - 1) : 0;
  const xAt = (index: number) => LEFT + (points.length > 1 ? index * step : plotWidth / 2);
  const yAt = (value: number) => TOP + plotHeight - (value / max) * plotHeight;
  const line = current.map((value, index) => `${index ? "L" : "M"}${xAt(index).toFixed(1)},${yAt(value).toFixed(1)}`).join(" ");
  const area = `${line} L${xAt(current.length - 1).toFixed(1)},${TOP + plotHeight} L${xAt(0).toFixed(1)},${TOP + plotHeight} Z`;
  const previousLine = previous.map((value, index) => `${index ? "L" : "M"}${xAt(index).toFixed(1)},${yAt(value).toFixed(1)}`).join(" ");

  const labelIndexes = useMemo(() => {
    if (points.length <= 7) return new Set(points.map((_, index) => index));
    const set = new Set<number>([0, points.length - 1]);
    const ticks = 5;
    for (let index = 1; index < ticks; index += 1) set.add(Math.round((index / ticks) * (points.length - 1)));
    return set;
  }, [points]);

  function move(event: PointerEvent<SVGSVGElement>) {
    if (!points.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relative = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const index = points.length > 1 ? Math.round((relative - LEFT) / step) : 0;
    setHover(Math.max(0, Math.min(points.length - 1, index)));
  }

  const active = hover !== null ? points[hover] : null;
  const activeValue = active ? (metric === "views" ? active.views : active.visits) : 0;
  const activePrevious = active ? (metric === "views" ? active.previousViews : active.previousVisits) : 0;

  return (
    <div className="admin-chart">
      <div className="admin-chart-legend">
        <span><i className="admin-legend-dot is-current" />{metricLabel}</span>
        {compare ? <span><i className="admin-legend-dash" />Попередній період</span> : null}
        <span className="admin-chart-hint">наведіть на точку</span>
      </div>
      <div className="admin-chart-stage">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Графік: ${metricLabel.toLowerCase()} за вибраний період`}
          tabIndex={0}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
          onFocus={() => setHover((value) => value ?? points.length - 1)}
          onBlur={() => setHover(null)}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              setHover((value) => {
                const base = value ?? points.length - 1;
                return Math.max(0, Math.min(points.length - 1, base + (event.key === "ArrowLeft" ? -1 : 1)));
              });
            }
            if (event.key === "Home") setHover(0);
            if (event.key === "End") setHover(points.length - 1);
          }}
        >
          <defs>
            <linearGradient id={`area-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--admin-blue)" stopOpacity="0.34" />
              <stop offset="100%" stopColor="var(--admin-blue)" stopOpacity="0.015" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((part) => {
            const y = TOP + plotHeight * part;
            return (
              <g key={part}>
                <line x1={LEFT} x2={WIDTH - RIGHT} y1={y} y2={y} className="admin-chart-gridline" />
                <text x={LEFT - 10} y={y + 4} textAnchor="end" className="admin-chart-axis">
                  {new Intl.NumberFormat("uk-UA", { notation: "compact", maximumFractionDigits: 1 }).format(max * (1 - part))}
                </text>
              </g>
            );
          })}

          {chartType === "area" ? <path d={area} fill={`url(#area-${gradientId})`} className="admin-chart-area" /> : null}
          {chartType === "bars" ? (
            <g>
              {current.map((value, index) => {
                const band = plotWidth / Math.max(1, points.length);
                const width = Math.max(2, Math.min(26, band * 0.52));
                const height = Math.max(1, (value / max) * plotHeight);
                return (
                  <rect
                    key={points[index].key}
                    x={xAt(index) - width / 2}
                    y={TOP + plotHeight - height}
                    width={width}
                    height={height}
                    rx={Math.min(4, width / 3)}
                    className="admin-chart-bar"
                    style={{ animationDelay: `${Math.min(index * 18, 500)}ms`, transformOrigin: `${xAt(index)}px ${TOP + plotHeight}px` }}
                  />
                );
              })}
            </g>
          ) : (
            <path
              d={line}
              fill="none"
              stroke="var(--admin-blue)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className="admin-chart-line"
            />
          )}

          {compare && points.length > 1 ? (
            <path d={previousLine} fill="none" className="admin-chart-previous" strokeWidth="2" />
          ) : null}

          {points.map((point, index) =>
            labelIndexes.has(index) ? (
              <text key={point.key} x={xAt(index)} y={HEIGHT - 14} textAnchor="middle" className="admin-chart-axis">
                {new Intl.DateTimeFormat("uk-UA", { day: "2-digit", month: "2-digit" }).format(new Date(`${point.date}T00:00:00.000Z`))}
              </text>
            ) : null,
          )}

          {hover !== null ? (
            <g className="admin-chart-cursor">
              <line x1={xAt(hover)} x2={xAt(hover)} y1={TOP} y2={TOP + plotHeight} />
              <circle cx={xAt(hover)} cy={yAt(current[hover] ?? 0)} r="5.5" />
            </g>
          ) : null}
        </svg>

        {active ? (
          <div
            className="admin-chart-tooltip"
            style={{ left: `${Math.min(88, Math.max(12, (xAt(hover ?? 0) / WIDTH) * 100))}%` }}
            role="status"
          >
            <strong>{formatDateFull(active.date)}</strong>
            <span><i className="admin-legend-dot is-current" />{metricLabel}: <b>{formatNumber(activeValue)}</b></span>
            {compare ? <span><i className="admin-legend-dash" />Попередній: <b>{formatNumber(activePrevious)}</b></span> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
