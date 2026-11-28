"use client";

import { Globe2, MonitorSmartphone, Route } from "lucide-react";
import { flagFor } from "@/lib/admin/countries";
import { channelTotals, deviceOptions, aggregateBy, shareOf } from "@/lib/admin/selectors";
import { CHANNEL_LABELS, formatNumber, formatPercent } from "@/lib/admin/format";
import type { StatsRow } from "@/lib/admin/types";
import { Panel } from "./ui";

const CHANNEL_COLORS: Record<string, string> = {
  search: "var(--admin-blue)",
  social: "var(--admin-magenta)",
  direct: "var(--admin-emerald)",
  other: "var(--admin-violet)",
};

export function CountriesPanel({ rows }: { rows: StatsRow[] }) {
  const all = aggregateBy(rows, (row) => row.country);
  const total = all.reduce((sum, country) => sum + country.views, 0);
  const top = all.slice(0, 7);
  const rest = all.slice(7);
  const restViews = rest.reduce((sum, country) => sum + country.views, 0);
  const items = rest.length
    ? [...top, { key: "__other", label: `Інші (${rest.length})`, views: restViews, visits: rest.reduce((sum, country) => sum + country.visits, 0) }]
    : top;
  const max = Math.max(1, ...items.map((item) => item.views));

  return (
    <Panel title="Країни" eyebrow="Географія" actions={<Globe2 className="admin-panel-icon" aria-hidden="true" />}>
      {items.length ? (
        <ul className="admin-ranking">
          {items.map((item, index) => (
            <li key={item.key}>
              <span className="admin-rank">{String(index + 1).padStart(2, "0")}</span>
              <span className="admin-country-flag" aria-hidden="true">{item.key === "__other" ? "•••" : flagFor(item.label)}</span>
              <span className="admin-rank-name" title={item.label}>{item.label}</span>
              <span className="admin-rank-bar" aria-hidden="true">
                <i style={{ width: `${(item.views / max) * 100}%` }} />
              </span>
              <span className="admin-rank-value">{formatNumber(item.views)}</span>
              <span className="admin-rank-share">{formatPercent(shareOf(item.views, total), 1)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="admin-inline-empty">Немає даних за вибраними фільтрами.</p>}
    </Panel>
  );
}

export function ChannelsPanel({ rows, selfHost }: { rows: StatsRow[]; selfHost: string }) {
  const channels = channelTotals(rows, selfHost);
  const total = channels.reduce((sum, item) => sum + item.views, 0);
  const max = Math.max(1, ...channels.map((item) => item.views));
  return (
    <Panel title="Канали трафіку" eyebrow="Джерела" actions={<Route className="admin-panel-icon" aria-hidden="true" />}>
      <div className="admin-channels">
        {channels.map((channel) => (
          <div key={channel.key} className="admin-channel-row">
            <div className="admin-channel-label">
              <span>{CHANNEL_LABELS[channel.channel]}</span>
              <span>{formatPercent(shareOf(channel.views, total), 0)}</span>
            </div>
            <div className="admin-channel-track" aria-hidden="true">
              <i
                style={{
                  width: `${Math.max(1, (channel.views / max) * 100)}%`,
                  background: CHANNEL_COLORS[channel.channel],
                }}
              />
            </div>
            <span className="admin-channel-value">{formatNumber(channel.views)}</span>
          </div>
        ))}
      </div>
      <p className="admin-panel-note">За referer host. Прямі — без зовнішнього джерела.</p>
    </Panel>
  );
}

const DEVICE_COLORS = ["var(--admin-blue)", "var(--admin-emerald)", "var(--admin-amber)", "var(--admin-violet)"];

export function DevicesPanel({ rows }: { rows: StatsRow[] }) {
  const devices = aggregateBy(rows, (row) => row.device);
  const total = devices.reduce((sum, item) => sum + item.views, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  return (
    <Panel title="Пристрої" eyebrow="Аудіторія" actions={<MonitorSmartphone className="admin-panel-icon" aria-hidden="true" />}>
      {devices.length ? (
        <div className="admin-device-layout">
          <div className="admin-donut-wrap">
            <svg viewBox="0 0 140 140" className="admin-donut" role="img" aria-label="Розподіл переглядів за пристроями">
              <circle cx="70" cy="70" r={radius} className="admin-donut-track" />
              {devices.map((device, index) => {
                const length = (device.views / (total || 1)) * circumference;
                const before = devices
                  .slice(0, index)
                  .reduce((sum, item) => sum + (item.views / (total || 1)) * circumference, 0);
                return (
                  <circle
                    key={device.key}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={DEVICE_COLORS[index % DEVICE_COLORS.length]}
                    strokeWidth="18"
                    strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`}
                    strokeDashoffset={-before}
                    strokeLinecap="round"
                    transform="rotate(-90 70 70)"
                  />
                );
              })}
            </svg>
            <div className="admin-donut-center">
              <strong>{formatNumber(total)}</strong>
              <span>переглядів</span>
            </div>
          </div>
          <ul className="admin-device-legend">
            {devices.map((device, index) => (
              <li key={device.key}>
                <i style={{ background: DEVICE_COLORS[index % DEVICE_COLORS.length] }} aria-hidden="true" />
                <span>{device.label}</span>
                <b>{formatPercent(shareOf(device.views, total), 0)}</b>
                <small>{formatNumber(device.views)}</small>
              </li>
            ))}
          </ul>
        </div>
      ) : <p className="admin-inline-empty">Немає даних за вибраними фільтрами.</p>}
    </Panel>
  );
}

function AudienceList({ rows, keyOf, title }: { rows: StatsRow[]; keyOf: (row: StatsRow) => string; title: string }) {
  const items = aggregateBy(rows, keyOf).slice(0, 6);
  const total = rows.reduce((sum, row) => sum + row.views, 0);
  const max = Math.max(1, ...items.map((item) => item.views));
  return (
    <div className="admin-audience-list">
      <h3>{title}</h3>
      {items.length ? items.map((item) => (
        <div key={item.key} className="admin-audience-row">
          <span className="admin-audience-name" title={item.label}>{item.label}</span>
          <span className="admin-audience-track" aria-hidden="true"><i style={{ width: `${(item.views / max) * 100}%` }} /></span>
          <span className="admin-audience-value">{formatPercent(shareOf(item.views, total), 0)}</span>
        </div>
      )) : <p className="admin-inline-empty">Немає даних.</p>}
    </div>
  );
}

export function AudiencePanel({ rows }: { rows: StatsRow[] }) {
  const devices = deviceOptions(rows);
  return (
    <Panel title="Браузери та ОС" eyebrow="Технології" actions={<span className="admin-mini-badge">{devices.length} типи пристроїв</span>}>
      <div className="admin-audience-grid">
        <AudienceList rows={rows} keyOf={(row) => row.browser} title="Браузери" />
        <AudienceList rows={rows} keyOf={(row) => row.os} title="Операційні системи" />
      </div>
    </Panel>
  );
}
