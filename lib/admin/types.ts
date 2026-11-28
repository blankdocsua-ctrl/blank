// Типи даних приватної панелі. API віддає лише знеособлені зрізи RUM.
export type StatsRow = {
  date: string;
  path: string;
  country: string;
  device: string;
  browser: string;
  os: string;
  referer: string;
  views: number;
  visits: number;
};

export type StatsPayload = {
  status: "live";
  cache?: "hit" | "miss";
  generatedAt: string;
  range: { from: string; to: string; days: number };
  previousRange: { from: string; to: string; days: number };
  rows: StatsRow[];
  previousRows: StatsRow[];
  truncated: boolean;
};

export type StatsProblem = {
  code: string;
  message: string;
  hint?: string;
  missing?: string[];
  detail?: {
    httpStatus?: number;
    errors?: Array<{ message: string; code?: string; path?: string }>;
  };
};

export type PageType = "all" | "documents" | "tools";
export type Granularity = "day" | "week";
export type Metric = "views" | "visits";
export type ChartType = "area" | "line" | "bars";

export type Filters = {
  country: string;
  device: string;
  pageType: PageType;
};

export type Point = {
  key: string;
  date: string;
  label: string;
  views: number;
  visits: number;
  previousViews: number;
  previousVisits: number;
};
