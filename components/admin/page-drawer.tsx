"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { flagFor } from "@/lib/admin/countries";
import { channelTotals, aggregateBy, buildPoints, shareOf, totalsFor } from "@/lib/admin/selectors";
import { CHANNEL_LABELS, formatDateFull, formatNumber, formatPercent, pathLabel, pathTypeLabel } from "@/lib/admin/format";
import type { StatsRow } from "@/lib/admin/types";

type Props = {
  path: string;
  rows: StatsRow[];
  previousRows: StatsRow[];
  range: { from: string; to: string };
  previousRange: { from: string; to: string };
  selfHost: string;
  onClose: () => void;
};

function DrawerTrend({ rows, range, previousRows, previousRange }: { rows: StatsRow[]; range: { from: string; to: string }; previousRows: StatsRow[]; previousRange: { from: string; to: string } }) {
  const points = buildPoints(rows, previousRows, range, previousRange, "day");
  const values = points.map((point) => point.views);
  const previous = points.map((point) => point.previousViews);
  const max = Math.max(1, ...values, ...previous);
  const width = 360;
  const height = 96;
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const x = (index: number) => (points.length > 1 ? index * step : width / 2);
  const y = (value: number) => height - 8 - (value / max) * (height - 18);
  const line = values.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  const prevLine = previous.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  return (
    <div className="admin-drawer-trend">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Тренд переглядів сторінки">
        <path d={area} className="admin-drawer-area" />
        <path d={line} className="admin-drawer-line" pathLength={1} />
        <path d={prevLine} className="admin-drawer-prev" />
      </svg>
      <div className="admin-drawer-trend-labels">
        <span>{formatDateFull(points[0]?.date ?? range.from)}</span>
        <span>{formatDateFull(points[points.length - 1]?.date ?? range.to)}</span>
      </div>
    </div>
  );
}

export function PageDrawer({ path, rows, previousRows, range, previousRange, selfHost, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
      if (event.key === "Tab") {
        const drawer = document.querySelector(".admin-drawer");
        if (!drawer) return;
        const focusable = drawer.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);

  const pageRows = rows.filter((row) => row.path === path);
  const pagePrevious = previousRows.filter((row) => row.path === path);
  const totals = totalsFor(pageRows);
  const previousTotals = totalsFor(pagePrevious);
  const countries = aggregateBy(pageRows, (row) => row.country).slice(0, 5);
  const channels = channelTotals(pageRows, selfHost);
  const channelsTotal = channels.reduce((sum, channel) => sum + channel.views, 0);
  const countryTotal = countries.reduce((sum, country) => sum + country.views, 0);

  return (
    <div className="admin-drawer-layer">
      <button type="button" className="admin-drawer-backdrop" aria-label="Закрити деталі" onClick={onClose} />
      <aside className="admin-drawer" role="dialog" aria-modal="true" aria-labelledby="admin-drawer-title">
        <header className="admin-drawer-head">
          <div>
            <p className="admin-eyebrow">{pathTypeLabel(path)} · деталі</p>
            <h2 id="admin-drawer-title">{pathLabel(path)}</h2>
            <p className="admin-drawer-path">{path}</p>
          </div>
          <button ref={closeRef} type="button" className="admin-icon-button" onClick={onClose} aria-label="Закрити">
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="admin-drawer-body">
          <div className="admin-drawer-kpis">
            <div><span>Перегляди</span><strong>{formatNumber(totals.views)}</strong><small>було {formatNumber(previousTotals.views)}</small></div>
            <div><span>Візити</span><strong>{formatNumber(totals.visits)}</strong><small>було {formatNumber(previousTotals.visits)}</small></div>
            <div><span>Країни</span><strong>{formatNumber(totals.countries)}</strong><small>за період</small></div>
          </div>

          <section>
            <h3 className="admin-drawer-subtitle">Тренд</h3>
            <DrawerTrend rows={pageRows} range={range} previousRows={pagePrevious} previousRange={previousRange} />
          </section>

          <section>
            <h3 className="admin-drawer-subtitle">Країни</h3>
            {countries.length ? (
              <ul className="admin-drawer-list">
                {countries.map((country) => (
                  <li key={country.key}>
                    <span aria-hidden="true">{flagFor(country.label)}</span>
                    <span>{country.label}</span>
                    <b>{formatNumber(country.views)}</b>
                    <small>{formatPercent(shareOf(country.views, countryTotal), 0)}</small>
                  </li>
                ))}
              </ul>
            ) : <p className="admin-inline-empty">Немає даних.</p>}
          </section>

          <section>
            <h3 className="admin-drawer-subtitle">Джерела</h3>
            <ul className="admin-drawer-list">
              {channels.map((channel) => (
                <li key={channel.key}>
                  <span className="admin-channel-dot" data-channel={channel.channel} aria-hidden="true" />
                  <span>{CHANNEL_LABELS[channel.channel]}</span>
                  <b>{formatNumber(channel.views)}</b>
                  <small>{formatPercent(shareOf(channel.views, channelsTotal), 0)}</small>
                </li>
              ))}
            </ul>
          </section>

          <p className="admin-panel-note">Дані цієї сторінки взяті з того самого знеособленого зрізу RUM.</p>
        </div>
      </aside>
    </div>
  );
}
