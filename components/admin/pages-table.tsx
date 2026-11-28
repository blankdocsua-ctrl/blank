"use client";

import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { aggregateBy, shareOf } from "@/lib/admin/selectors";
import { formatNumber, formatPercent, pathLabel } from "@/lib/admin/format";
import type { PageType, StatsRow } from "@/lib/admin/types";
import { Panel } from "./ui";

export type SortKey = "path" | "views" | "visits" | "share";
export type SortDir = "asc" | "desc";

type Props = {
  rows: StatsRow[];
  pageType: PageType;
  onPageType: (value: PageType) => void;
  search: string;
  onSearch: (value: string) => void;
  sort: { key: SortKey; dir: SortDir };
  onSort: (key: SortKey) => void;
  onOpen: (path: string) => void;
};

export function PagesTable({ rows, pageType, onPageType, search, onSearch, sort, onSort, onOpen }: Props) {
  const pages = aggregateBy(rows, (row) => row.path).map((page) => ({
    ...page,
    share: shareOf(page.views, rows.reduce((sum, row) => sum + row.views, 0)),
  }));
  const query = search.trim().toLowerCase();
  const filtered = query
    ? pages.filter((page) => page.key.toLowerCase().includes(query) || pathLabel(page.key).toLowerCase().includes(query))
    : pages;
  const sorted = [...filtered].sort((a, b) => {
    const direction = sort.dir === "asc" ? 1 : -1;
    if (sort.key === "path") return pathLabel(a.key).localeCompare(pathLabel(b.key), "uk") * direction;
    if (sort.key === "share") return (a.share - b.share) * direction;
    return ((a[sort.key] ?? 0) - (b[sort.key] ?? 0)) * direction;
  });
  const visible = sorted.slice(0, 80);

  function header(key: SortKey, label: string) {
    const active = sort.key === key;
    return (
      <button type="button" onClick={() => onSort(key)} aria-label={`Сортувати за ${label}`}>
        {label}
        {active ? (sort.dir === "asc" ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />) : null}
      </button>
    );
  }

  return (
    <Panel
      title="Популярні сторінки"
      eyebrow="Контент"
      className="admin-pages-panel"
      actions={
        <div className="admin-table-segments" role="group" aria-label="Тип сторінки в таблиці">
          <button type="button" className={pageType === "all" ? "is-active" : ""} onClick={() => onPageType("all")}>Усі</button>
          <button type="button" className={pageType === "documents" ? "is-active" : ""} onClick={() => onPageType("documents")}>Документи</button>
          <button type="button" className={pageType === "tools" ? "is-active" : ""} onClick={() => onPageType("tools")}>Інструменти</button>
        </div>
      }
    >
      <div className="admin-table-toolbar">
        <label className="admin-search">
          <Search aria-hidden="true" />
          <span className="admin-sr-only">Пошук сторінки</span>
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Знайти сторінку…"
          />
        </label>
        <span className="admin-table-count">{formatNumber(sorted.length)} сторінок</span>
      </div>

      {visible.length ? (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">{header("path", "Сторінка")}</th>
                  <th scope="col">{header("views", "Перегляди")}</th>
                  <th scope="col">{header("visits", "Візити")}</th>
                  <th scope="col">{header("share", "Частка")}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((page) => (
                  <tr
                    key={page.key}
                    onClick={() => onOpen(page.key)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onOpen(page.key);
                      }
                    }}
                    tabIndex={0}
                    aria-label={`Відкрити деталі: ${pathLabel(page.key)}`}
                  >
                    <td data-label="Сторінка">
                      <span className="admin-page-title">{pathLabel(page.key)}</span>
                      <span className="admin-page-path">{page.key}</span>
                    </td>
                    <td data-label="Перегляди"><span className="admin-table-number">{formatNumber(page.views)}</span></td>
                    <td data-label="Візити"><span className="admin-table-number">{formatNumber(page.visits)}</span></td>
                    <td data-label="Частка">
                      <span className="admin-share-cell">
                        <span className="admin-share-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, page.share)}%` }} /></span>
                        <span>{formatPercent(page.share, 1)}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sorted.length > visible.length ? (
            <p className="admin-panel-note">Показано перші {visible.length} із {formatNumber(sorted.length)}. Уточніть пошук.</p>
          ) : null}
        </>
      ) : (
        <p className="admin-inline-empty">За цим пошуком сторінок немає. {query ? "Спробуйте інший запит." : ""}</p>
      )}
    </Panel>
  );
}
