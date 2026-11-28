"use client";

import {
  BarChart3,
  CalendarDays,
  Download,
  FileText,
  FlaskConical,
  GitCompareArrows,
  MapPin,
  MonitorSmartphone,
  RefreshCw,
  RotateCcw,
  Timer,
} from "lucide-react";
import { flagFor } from "@/lib/admin/countries";
import type { ChartType, Filters, Granularity, Metric } from "@/lib/admin/types";

type RangePreset = 7 | 30 | 90 | "custom";
type Props = {
  from: string;
  to: string;
  maxDate: string;
  preset: RangePreset;
  onPreset: (preset: 7 | 30 | 90) => void;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  granularity: Granularity;
  onGranularity: (value: Granularity) => void;
  metric: Metric;
  onMetric: (value: Metric) => void;
  chartType: ChartType;
  onChartType: (value: ChartType) => void;
  filters: Filters;
  countryOptions: string[];
  deviceOptions: string[];
  onFilters: (value: Filters) => void;
  compare: boolean;
  onCompare: (value: boolean) => void;
  autoRefresh: boolean;
  onAutoRefresh: (value: boolean) => void;
  interval: number;
  onInterval: (value: number) => void;
  onExport: () => void;
  onReset: () => void;
  demo: boolean;
  demoAuto: boolean;
  onDemo: (value: boolean) => void;
  loading: boolean;
};

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`admin-switch ${checked ? "is-on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="admin-switch-knob" aria-hidden="true" />
    </button>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="admin-segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={option.value === value ? "is-active" : ""}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ControlPanel(props: Props) {
  const {
    from, to, maxDate, preset, onPreset, onFrom, onTo,
    granularity, onGranularity, metric, onMetric, chartType, onChartType,
    filters, countryOptions, deviceOptions, onFilters,
    compare, onCompare, autoRefresh, onAutoRefresh, interval, onInterval,
    onExport, onReset, demo, demoAuto, onDemo, loading,
  } = props;

  return (
    <div className="admin-controls" aria-label="Керування аналітикою">
      <div className="admin-controls-head">
        <div>
          <p className="admin-eyebrow">Керування</p>
          <h2>Зрізи даних</h2>
        </div>
        {loading ? <RefreshCw className="admin-spin admin-controls-spinner" aria-label="Оновлюємо" /> : null}
      </div>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <CalendarDays aria-hidden="true" />
          <span>Діапазон</span>
          <span className="admin-control-index">01</span>
        </div>
        <div className="admin-range-buttons">
          {([7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              className={preset === days ? "is-active" : ""}
              aria-pressed={preset === days}
              onClick={() => onPreset(days)}
            >
              {days} днів
            </button>
          ))}
        </div>
        <div className="admin-date-fields">
          <label>
            <span>Від</span>
            <input type="date" value={from} max={to || maxDate} onChange={(event) => onFrom(event.target.value)} />
          </label>
          <label>
            <span>До</span>
            <input type="date" value={to} min={from} max={maxDate} onChange={(event) => onTo(event.target.value)} />
          </label>
        </div>
      </section>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <BarChart3 aria-hidden="true" />
          <span>Гранулярність</span>
          <span className="admin-control-index">02</span>
        </div>
        <Segmented
          label="Гранулярність"
          value={granularity}
          onChange={onGranularity}
          options={[{ value: "day", label: "День" }, { value: "week", label: "Тиждень" }]}
        />
      </section>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <BarChart3 aria-hidden="true" />
          <span>Метрика</span>
          <span className="admin-control-index">03</span>
        </div>
        <Segmented
          label="Метрика"
          value={metric}
          onChange={onMetric}
          options={[{ value: "views", label: "Перегляди" }, { value: "visits", label: "Візити" }]}
        />
      </section>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <BarChart3 aria-hidden="true" />
          <span>Тип графіка</span>
          <span className="admin-control-index">04</span>
        </div>
        <Segmented
          label="Тип графіка"
          value={chartType}
          onChange={onChartType}
          options={[{ value: "area", label: "Область" }, { value: "line", label: "Лінії" }, { value: "bars", label: "Стовпці" }]}
        />
      </section>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <MapPin aria-hidden="true" />
          <span>Країна</span>
          <span className="admin-control-index">05</span>
        </div>
        <div className="admin-select-wrap">
          <select
            aria-label="Фільтр країни"
            value={filters.country}
            onChange={(event) => onFilters({ ...filters, country: event.target.value })}
          >
            <option value="all">Усі країни</option>
            {countryOptions.map((country) => (
              <option key={country} value={country}>{flagFor(country)} {country}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <MonitorSmartphone aria-hidden="true" />
          <span>Пристрій</span>
          <span className="admin-control-index">06</span>
        </div>
        <div className="admin-select-wrap">
          <select
            aria-label="Фільтр пристрою"
            value={filters.device}
            onChange={(event) => onFilters({ ...filters, device: event.target.value })}
          >
            <option value="all">Усі пристрої</option>
            {deviceOptions.map((device) => (
              <option key={device} value={device}>{device}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <FileText aria-hidden="true" />
          <span>Тип сторінки</span>
          <span className="admin-control-index">07</span>
        </div>
        <Segmented
          label="Тип сторінки"
          value={filters.pageType}
          onChange={(pageType) => onFilters({ ...filters, pageType })}
          options={[{ value: "all", label: "Усі" }, { value: "documents", label: "Документи" }, { value: "tools", label: "Інструменти" }]}
        />
      </section>

      <section className="admin-toggle-row">
        <div>
          <GitCompareArrows aria-hidden="true" />
          <span>Порівняння</span>
          <small>з попереднім періодом</small>
        </div>
        <Switch checked={compare} onChange={onCompare} label="Порівняння з попереднім періодом" />
      </section>

      <section className="admin-toggle-row">
        <div>
          <RefreshCw aria-hidden="true" />
          <span>Автооновлення</span>
          <small>{autoRefresh ? "увімкнено" : "вимкнено"}</small>
        </div>
        <Switch checked={autoRefresh} onChange={onAutoRefresh} label="Автооновлення" />
      </section>

      <section className="admin-control-group">
        <div className="admin-control-label">
          <Timer aria-hidden="true" />
          <span>Інтервал</span>
          <span className="admin-control-index">10</span>
        </div>
        <div className="admin-select-wrap">
          <select
            aria-label="Інтервал автооновлення"
            value={interval}
            disabled={!autoRefresh}
            onChange={(event) => onInterval(Number(event.target.value))}
          >
            <option value={60}>Кожну хвилину</option>
            <option value={300}>Кожні 5 хвилин</option>
            <option value={900}>Кожні 15 хвилин</option>
          </select>
        </div>
      </section>

      <section className="admin-toggle-row admin-demo-row">
        <div>
          <FlaskConical aria-hidden="true" />
          <span>Демо-дані</span>
          <small>{demoAuto ? "авто: реальних даних нуль" : "для перевірки панелі"}</small>
        </div>
        <Switch checked={demo} onChange={onDemo} label="Демо-дані" />
      </section>

      <div className="admin-control-actions">
        <button type="button" className="admin-secondary-button" onClick={onExport}>
          <Download aria-hidden="true" />
          Експорт CSV
        </button>
        <button type="button" className="admin-quiet-button" onClick={onReset}>
          <RotateCcw aria-hidden="true" />
          Скинути фільтри
        </button>
      </div>
    </div>
  );
}
