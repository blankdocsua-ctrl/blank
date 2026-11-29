"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlaskConical,
  LogOut,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { ControlPanel } from "./control-panel";
import { KpiGrid } from "./kpi-grid";
import { LoginPanel } from "./login-panel";
import { PageDrawer } from "./page-drawer";
import { PagesTable, type SortDir, type SortKey } from "./pages-table";
import { AudiencePanel, ChannelsPanel, CountriesPanel, DevicesPanel } from "./panels";
import { TrendChart } from "./trend-chart";
import { EmptyState, Panel } from "./ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { makeDemo } from "@/lib/admin/demo";
import { downloadCsv } from "@/lib/admin/csv";
import { addDays, daysBetween, formatDate, formatDateFull, todayIso } from "@/lib/admin/format";
import {
  buildPoints,
  countryOptions,
  dailyKpis,
  deviceOptions,
  filterRows,
  totalsFor,
} from "@/lib/admin/selectors";
import type { ChartType, Filters, Granularity, Metric, StatsPayload, StatsProblem } from "@/lib/admin/types";

type RangePreset = 7 | 30 | 90 | "custom";
type Session = "checking" | "out" | "in";

const DEFAULT_FILTERS: Filters = { country: "all", device: "all", pageType: "all" };

function Skeleton() {
  return (
    <div className="admin-skeleton" aria-label="Завантажуємо статистику">
      <div className="admin-skeleton-kpis">
        {[0, 1, 2, 3, 4].map((index) => <div key={index} className="admin-skeleton-card" />)}
      </div>
      <div className="admin-skeleton-chart" />
      <div className="admin-skeleton-panels">
        <div /><div /><div />
      </div>
    </div>
  );
}

const ERROR_TITLES: Record<string, string> = {
  not_configured: "Бракує налаштувань Cloudflare",
  auth: "Cloudflare відхилив токен",
  query: "Cloudflare відхилив запит",
  rate_limited: "Забагато запитів до Cloudflare",
  empty_account: "Cloudflare не знайшов акаунт",
  network: "Немає зв'язку з Cloudflare",
  upstream: "Cloudflare тимчасово недоступний",
};

function ErrorState({ problem, onRetry }: { problem: StatsProblem; onRetry: () => void }) {
  const technical = problem.detail?.errors ?? [];
  return (
    <Panel title="Не вдалося завантажити" eyebrow="Помилка API">
      <div className="admin-error-state">
        <TriangleAlert aria-hidden="true" />
        <h3>{ERROR_TITLES[problem.code] ?? "Cloudflare не віддав статистику"}</h3>
        <p>{problem.message}</p>
        {problem.hint ? <p className="admin-error-hint">{problem.hint}</p> : null}
        {technical.length > 0 ? (
          <details className="admin-error-details">
            <summary>
              Технічні деталі{problem.detail?.httpStatus ? ` · HTTP ${problem.detail.httpStatus}` : ""}
            </summary>
            <pre>{technical.map((item) => [item.message, item.code ? `[${item.code}]` : "", item.path ? `(${item.path})` : ""].filter(Boolean).join(" ")).join("\n")}</pre>
          </details>
        ) : null}
        <button type="button" className="admin-primary-button" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          Повторити
        </button>
      </div>
    </Panel>
  );
}

export function AdminApp() {
  const [session, setSession] = useState<Session>("checking");
  const [data, setData] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<StatsProblem | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const [from, setFrom] = useState(() => addDays(todayIso(), -29));
  const [to, setTo] = useState(() => todayIso());
  const [preset, setPreset] = useState<RangePreset>(30);
  const [granularity, setGranularity] = useState<Granularity>("day");
  const [metric, setMetric] = useState<Metric>("views");
  const [chartType, setChartType] = useState<ChartType>("area");
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [compare, setCompare] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [interval, setInterval] = useState(300);
  const [demoMode, setDemoMode] = useState<boolean | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "views", dir: "desc" });
  const [drawerPath, setDrawerPath] = useState<string | null>(null);

  const rangeRef = useRef({ from, to });
  const abortRef = useRef<AbortController | null>(null);
  const sequenceRef = useRef(0);
  const rangeKey = `${from}|${to}`;

  useEffect(() => {
    let active = true;
    fetch("/api/session", { cache: "no-store" })
      .then((response) => {
        if (active) setSession(response.ok ? "in" : "out");
      })
      .catch(() => {
        if (active) setSession("out");
      });
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  const loadStats = useCallback(async () => {
    const requested = { ...rangeRef.current };
    const key = `${requested.from}|${requested.to}`;
    const sequence = ++sequenceRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setProblem(null);
    try {
      const response = await fetch(`/api/stats?from=${requested.from}&to=${requested.to}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (sequence !== sequenceRef.current) return;
      if (response.status === 401) {
        setSession("out");
        setData(null);
        setLoadedKey(null);
        return;
      }
      const payload = (await response.json().catch(() => ({}))) as StatsPayload & Partial<StatsProblem> & { error?: string };
      if (!response.ok) {
        setProblem({
          code: payload.error || payload.code || "api",
          message: payload.message || `API повернув HTTP ${response.status}.`,
          hint: payload.hint,
          missing: payload.missing,
          detail: payload.detail,
        });
        return;
      }
      setData(payload);
      setLoadedKey(key);
    } catch (cause) {
      if (controller.signal.aborted || sequence !== sequenceRef.current) return;
      setProblem({
        code: "network",
        message: cause instanceof Error ? `Немає відповіді від API: ${cause.message}` : "Невідома помилка API.",
        hint: "Перевірте з'єднання й повторіть запит.",
      });
    } finally {
      if (sequence === sequenceRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session !== "in" || loadedKey === rangeKey) return;
    const timer = window.setTimeout(() => void loadStats(), 0);
    return () => window.clearTimeout(timer);
  }, [session, loadedKey, rangeKey, loadStats]);

  useEffect(() => {
    if (session !== "in" || !autoRefresh) return;
    const timer = window.setInterval(() => void loadStats(), Math.max(60, interval) * 1000);
    return () => window.clearInterval(timer);
  }, [session, autoRefresh, interval, loadStats]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && session === "in" && autoRefresh) void loadStats();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [session, autoRefresh, loadStats]);

  function choosePreset(days: 7 | 30 | 90) {
    const end = todayIso();
    const start = addDays(end, -(days - 1));
    rangeRef.current = { from: start, to: end };
    setTo(end);
    setFrom(start);
    setPreset(days);
  }

  function chooseFrom(value: string) {
    if (!value) return;
    const nextTo = value > to ? value : to;
    rangeRef.current = { from: value, to: nextTo };
    setFrom(value);
    if (nextTo !== to) setTo(nextTo);
    setPreset("custom");
  }

  function chooseTo(value: string) {
    if (!value) return;
    const nextFrom = value < from ? value : from;
    rangeRef.current = { from: nextFrom, to: value };
    setTo(value);
    if (nextFrom !== from) setFrom(nextFrom);
    setPreset("custom");
  }

  async function logout() {
    try {
      await fetch("/api/logout", { method: "POST" });
    } finally {
      setSession("out");
      setData(null);
      setLoadedKey(null);
      setDemoMode(null);
      setDrawerPath(null);
      setProblem(null);
      abortRef.current?.abort();
    }
  }

  function resetFilters() {
    setFilters(DEFAULT_FILTERS);
    setCompare(true);
    setSearch("");
    setSort({ key: "views", dir: "desc" });
    setDrawerPath(null);
  }

  const dataForView = session === "in" && data && loadedKey === rangeKey ? data : null;
  const realEmpty = Boolean(dataForView && dataForView.rows.length === 0);
  const autoDemo = demoMode === null && realEmpty;
  const effectiveDemo = demoMode === true || autoDemo;
  const demo = useMemo(
    () => (effectiveDemo ? makeDemo(from, to) : null),
    [effectiveDemo, from, to],
  );

  const viewRows = useMemo(() => demo?.rows ?? dataForView?.rows ?? [], [demo, dataForView]);
  const viewPrevious = useMemo(() => demo?.previousRows ?? dataForView?.previousRows ?? [], [demo, dataForView]);
  const activeRange = useMemo(
    () => (demo ? { from, to, days: daysBetween(from, to) } : dataForView?.range ?? { from, to, days: daysBetween(from, to) }),
    [demo, from, to, dataForView],
  );
  const previousRange = useMemo(
    () =>
      demo
        ? { from: demo.previousFrom, to: demo.previousTo, days: daysBetween(demo.previousFrom, demo.previousTo) }
        : dataForView?.previousRange ?? {
            from: addDays(from, -activeRange.days),
            to: addDays(from, -1),
            days: activeRange.days,
          },
    [demo, dataForView, from, activeRange.days],
  );

  const countries = useMemo(() => countryOptions(viewRows), [viewRows]);
  const devices = useMemo(() => deviceOptions(viewRows), [viewRows]);
  const appliedFilters: Filters = useMemo(
    () => ({
      country: filters.country === "all" || countries.includes(filters.country) ? filters.country : "all",
      device: filters.device === "all" || devices.includes(filters.device) ? filters.device : "all",
      pageType: filters.pageType,
    }),
    [filters.country, filters.device, filters.pageType, countries, devices],
  );
  const filteredRows = useMemo(() => filterRows(viewRows, appliedFilters), [viewRows, appliedFilters]);
  const filteredPrevious = useMemo(() => filterRows(viewPrevious, appliedFilters), [viewPrevious, appliedFilters]);
  const totals = useMemo(() => totalsFor(filteredRows), [filteredRows]);
  const previousTotals = useMemo(() => totalsFor(filteredPrevious), [filteredPrevious]);
  const daily = useMemo(() => dailyKpis(filteredRows, activeRange.from, activeRange.to), [filteredRows, activeRange.from, activeRange.to]);
  const points = useMemo(
    () => buildPoints(filteredRows, filteredPrevious, activeRange, previousRange, granularity),
    [filteredRows, filteredPrevious, activeRange, previousRange, granularity],
  );
  const spark = {
    views: daily.map((point) => point.views),
    visits: daily.map((point) => point.visits),
    pagesPerVisit: daily.map((point) => point.pagesPerVisit),
    countries: daily.map((point) => point.countries),
    documentShare: daily.map((point) => point.documentShare),
  };

  const status = effectiveDemo
    ? { label: "Демо", tone: "demo" }
    : !dataForView
      ? { label: "З'єднання", tone: "sync" }
      : dataForView.cache === "hit"
        ? { label: "Кеш", tone: "cache" }
        : { label: "Живі", tone: "live" };

  const rangeLabel = `${formatDate(activeRange.from)} — ${formatDate(activeRange.to)}`;
  const generatedLabel = dataForView?.generatedAt
    ? new Intl.DateTimeFormat("uk-UA", { hour: "2-digit", minute: "2-digit" }).format(new Date(dataForView.generatedAt))
    : null;

  if (session !== "in") {
    return (
      <LoginPanel
        checking={session === "checking"}
        onSuccess={() => {
          setSession("in");
          setLoadedKey(null);
          setProblem(null);
          setLoading(true);
        }}
      />
    );
  }

  const hasRows = viewRows.length > 0;
  const error = problem?.message ?? "";
  const showSkeleton = !hasRows && !effectiveDemo && !error && (loading || !dataForView);
  const showError = Boolean(problem) && !hasRows && !effectiveDemo;
  const showEmpty = !loading && !error && Boolean(dataForView) && !hasRows && !effectiveDemo;
  const filteredEmpty = hasRows && filteredRows.length === 0;

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-header-brand">
          <span className="admin-brand-mark" aria-hidden="true">Б</span>
          <div>
            <strong>Бланк <span>· Аналітика</span></strong>
            <small>Панель власника</small>
          </div>
        </div>
        <div className="admin-header-meta">
          <span className={`admin-status is-${status.tone}`} title="Стан даних">
            <i aria-hidden="true" />
            {status.label}
          </span>
          <span className="admin-header-range">{rangeLabel}</span>
          {generatedLabel ? <span className="admin-header-updated">оновлено {generatedLabel}</span> : null}
        </div>
        <div className="admin-header-actions">
          <ThemeToggle
            label="Змінити тему оформлення"
            toDark="Темна тема"
            toLight="Світла тема"
            className="admin-theme-toggle"
          />
          <button type="button" className="admin-icon-button" onClick={() => void loadStats()} aria-label="Оновити статистику" title="Оновити">
            <RefreshCw className={loading ? "admin-spin" : ""} aria-hidden="true" />
          </button>
          <button type="button" className="admin-quiet-button admin-logout" onClick={() => void logout()}>
            <LogOut aria-hidden="true" />
            <span>Вийти</span>
          </button>
        </div>
      </header>

      {effectiveDemo ? (
        <div className="admin-demo-ribbon" role="status">
          <FlaskConical aria-hidden="true" />
          <strong>ДЕМО-ДАНІ</strong>
          <span>{autoDemo ? "Реальних даних ще немає — показано демонстраційний приклад, не статистику сайту." : "Увімкнено демонстраційний режим. Цифри не є статистикою сайту."}</span>
          <button type="button" onClick={() => setDemoMode(false)}>Вимкнути</button>
        </div>
      ) : null}

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <ControlPanel
            from={from}
            to={to}
            maxDate={todayIso()}
            preset={preset}
            onPreset={choosePreset}
            onFrom={chooseFrom}
            onTo={chooseTo}
            granularity={granularity}
            onGranularity={setGranularity}
            metric={metric}
            onMetric={setMetric}
            chartType={chartType}
            onChartType={setChartType}
            filters={appliedFilters}
            countryOptions={countries}
            deviceOptions={devices}
            onFilters={setFilters}
            compare={compare}
            onCompare={setCompare}
            autoRefresh={autoRefresh}
            onAutoRefresh={setAutoRefresh}
            interval={interval}
            onInterval={setInterval}
            onExport={() => downloadCsv(filteredRows, activeRange.from, activeRange.to)}
            onReset={resetFilters}
            demo={effectiveDemo}
            demoAuto={autoDemo}
            onDemo={(value) => setDemoMode(value)}
            loading={loading}
          />
        </aside>

        <main className="admin-results">
          <div className="admin-results-head">
            <div>
              <p className="admin-eyebrow">Огляд трафіку</p>
              <h1>Статистика відвідувань</h1>
              <p>
                {formatDateFull(activeRange.from)} — {formatDateFull(activeRange.to)}
                {compare ? ` · порівняння з ${formatDateFull(previousRange.from)} — ${formatDateFull(previousRange.to)}` : ""}
              </p>
            </div>
            <div className="admin-results-badges">
              <span className="admin-data-badge"><ShieldCheck aria-hidden="true" />Без cookie · без PII</span>
              {dataForView?.truncated ? <span className="admin-warning-badge">Ліміт 10 000 груп</span> : null}
            </div>
          </div>

          {error && hasRows && !effectiveDemo ? (
            <div className="admin-inline-error" role="alert">
              <TriangleAlert aria-hidden="true" />
              <span>{error}</span>
              <button type="button" onClick={() => void loadStats()}>Повторити</button>
            </div>
          ) : null}

          {dataForView?.truncated ? (
            <div className="admin-inline-notice">
              Cloudflare повернув граничний обсяг груп. Звузьте діапазон, щоб графік і таблиця були точними.
            </div>
          ) : null}

          {showSkeleton ? <Skeleton /> : null}
          {showError && problem ? <ErrorState problem={problem} onRetry={() => void loadStats()} /> : null}
          {showEmpty ? (
            <EmptyState
              title="Даних ще немає"
              text="Cloudflare Web Analytics не зафіксував відвідувань за цей період. Перевірте, що beacon підключений на публічних сторінках, і зачекайте кілька хвилин."
              action={<button type="button" className="admin-secondary-button" onClick={() => void loadStats()}>Оновити</button>}
            />
          ) : null}

          {!showSkeleton && !showError && !showEmpty ? (
            <>
              {filteredEmpty ? (
                <div className="admin-filter-empty">
                  <p>За вибраними фільтрами немає переглядів.</p>
                  <button type="button" onClick={resetFilters}>Скинути фільтри</button>
                </div>
              ) : null}

              <KpiGrid totals={totals} previous={previousTotals} spark={spark} />

              <div className="admin-split admin-split-chart">
                <Panel
                  title="Тренд"
                  eyebrow={metric === "views" ? "Перегляди" : "Візити"}
                  className="admin-chart-panel"
                  actions={
                    <div className="admin-chart-meta">
                      {compare ? <span className="admin-mini-badge">порівняння</span> : null}
                      <span className="admin-mini-badge">{granularity === "day" ? "день" : "тиждень"}</span>
                    </div>
                  }
                >
                  {points.length ? (
                    <TrendChart points={points} metric={metric} chartType={chartType} compare={compare} />
                  ) : <p className="admin-inline-empty">Немає точок для графіка.</p>}
                </Panel>
                <ChannelsPanel rows={filteredRows} selfHost="" />
              </div>

              <div className="admin-split admin-split-three">
                <CountriesPanel rows={filteredRows} />
                <DevicesPanel rows={filteredRows} />
                <AudiencePanel rows={filteredRows} />
              </div>

              <PagesTable
                rows={filteredRows}
                pageType={appliedFilters.pageType}
                onPageType={(pageType) => setFilters({ ...appliedFilters, pageType })}
                search={search}
                onSearch={setSearch}
                sort={sort}
                onSort={(key) => setSort((current) => ({
                  key,
                  dir: current.key === key ? (current.dir === "asc" ? "desc" : "asc") : key === "path" ? "asc" : "desc",
                }))}
                onOpen={setDrawerPath}
              />

              <footer className="admin-footnote">
                <p>
                  Джерело: Cloudflare Web Analytics (RUM). Збираються лише URL, країна, пристрій, браузер,
                  ОС, referer host і час. Поля форм, документи, чернетки, IBAN, картки й паролі не читаються.
                </p>
                <p>
                  «Візити» — сума сесій Cloudflare за групами; для сторінок вона може перевищувати кількість
                  унікальних сесій сайту. Попередній період: {formatDateFull(previousRange.from)} — {formatDateFull(previousRange.to)}.
                </p>
              </footer>
            </>
          ) : null}
        </main>
      </div>

      {drawerPath ? (
        <PageDrawer
          path={drawerPath}
          rows={filteredRows}
          previousRows={filteredPrevious}
          range={activeRange}
          previousRange={previousRange}
          selfHost=""
          onClose={() => setDrawerPath(null)}
        />
      ) : null}
    </div>
  );
}
