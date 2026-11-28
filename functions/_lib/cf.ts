export type Env = {
  CF_API_TOKEN?: string;
  CF_ACCOUNT_TAG?: string;
  CF_SITE_TAG?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
};

export type Context = {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
  waitUntil: (promise: Promise<unknown>) => void;
};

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

type GqlError = {
  message?: string;
  code?: string | number;
  path?: Array<string | number>;
  locations?: Array<{ line?: number; column?: number }>;
};

type GqlGroup = {
  count?: number;
  sum?: { visits?: number } | null;
  dimensions?: {
    date?: string | null;
    requestPath?: string | null;
    countryName?: string | null;
    deviceType?: string | null;
    refererHost?: string | null;
    userAgentBrowser?: string | null;
    userAgentOS?: string | null;
  } | null;
};

type GqlPayload = {
  data?: { viewer?: { accounts?: Array<{ current?: GqlGroup[]; previous?: GqlGroup[] }> } };
  errors?: GqlError[];
};

export type StatsErrorDetail = {
  httpStatus?: number;
  errors?: Array<{ message: string; code?: string; path?: string }>;
};

const QUERY = `query BlankStats(
  $accountTag: String!
  $siteTag: String!
  $from: Date!
  $to: Date!
  $prevFrom: Date!
  $prevTo: Date!
) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      current: rumPageloadEventsAdaptiveGroups(
        filter: { siteTag: $siteTag, date_geq: $from, date_leq: $to }
        limit: 10000
        orderBy: [date_ASC]
      ) {
        count
        sum { visits }
        dimensions {
          date
          requestPath
          countryName
          deviceType
          refererHost
          userAgentBrowser
          userAgentOS
        }
      }
      previous: rumPageloadEventsAdaptiveGroups(
        filter: { siteTag: $siteTag, date_geq: $prevFrom, date_leq: $prevTo }
        limit: 10000
        orderBy: [date_ASC]
      ) {
        count
        sum { visits }
        dimensions {
          date
          requestPath
          countryName
          deviceType
          refererHost
          userAgentBrowser
          userAgentOS
        }
      }
    }
  }
}`;

function normalize(group: GqlGroup): StatsRow {
  const d = group.dimensions ?? {};
  return {
    date: String(d.date ?? "").slice(0, 10),
    path: d.requestPath || "/",
    country: d.countryName || "Невідомо",
    device: d.deviceType || "Інше",
    browser: d.userAgentBrowser || "Інше",
    os: d.userAgentOS || "Інше",
    referer: d.refererHost || "",
    views: Number(group.count ?? 0),
    visits: Number(group.sum?.visits ?? 0),
  };
}

export class StatsError extends Error {
  code: string;
  hint?: string;
  detail?: StatsErrorDetail;
  missing?: string[];

  constructor(
    code: string,
    message: string,
    options: { hint?: string; detail?: StatsErrorDetail; missing?: string[] } = {},
  ) {
    super(message);
    this.code = code;
    this.hint = options.hint;
    this.detail = options.detail;
    this.missing = options.missing;
  }
}

function cleanErrors(errors: GqlError[] | undefined): NonNullable<StatsErrorDetail["errors"]> {
  return (errors ?? []).slice(0, 6).map((error) => ({
    message: String(error.message ?? "Без тексту").slice(0, 600),
    code: error.code === undefined ? undefined : String(error.code).slice(0, 80),
    path: Array.isArray(error.path) ? error.path.map(String).join(".") : undefined,
  }));
}

function reasonOf(errors: NonNullable<StatsErrorDetail["errors"]>): string {
  return errors
    .map((error) => (error.code ? `${error.message} [${error.code}]` : error.message))
    .join("; ");
}

function logFailure(error: StatsError): void {
  console.error(
    "[stats] cloudflare_error",
    JSON.stringify({
      code: error.code,
      message: error.message,
      hint: error.hint,
      missing: error.missing,
      detail: error.detail,
    }),
  );
}

function fail(
  code: string,
  message: string,
  options: { hint?: string; detail?: StatsErrorDetail; missing?: string[] } = {},
): never {
  const error = new StatsError(code, message, options);
  logFailure(error);
  throw error;
}

export type CloudflareResult = {
  rows: StatsRow[];
  previousRows: StatsRow[];
  truncated: boolean;
};

export async function fetchRumStats(
  env: Env,
  from: string,
  to: string,
  prevFrom: string,
  prevTo: string,
): Promise<CloudflareResult> {
  const token = env.CF_API_TOKEN?.trim();
  const accountTag = env.CF_ACCOUNT_TAG?.trim();
  const siteTag = env.CF_SITE_TAG?.trim();
  const missing = [
    !token ? "CF_API_TOKEN" : "",
    !accountTag ? "CF_ACCOUNT_TAG" : "",
    !siteTag ? "CF_SITE_TAG" : "",
  ].filter(Boolean);

  if (missing.length > 0) {
    fail("not_configured", `Не задано обов'язкові змінні: ${missing.join(", ")}.`, {
      hint: "Додайте їх у Cloudflare Pages → Settings → Variables and Secrets, потім виконайте повторний деплой.",
      missing,
    });
  }

  let response: Response;
  try {
    response = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: QUERY,
        variables: { accountTag, siteTag, from, to, prevFrom, prevTo },
      }),
    });
  } catch {
    fail("network", "Не вдалося з'єднатися з Cloudflare GraphQL API.", {
      hint: "Перевірте доступ до api.cloudflare.com і повторіть запит.",
    });
  }

  let payload: GqlPayload | null = null;
  try {
    payload = (await response.json()) as GqlPayload;
  } catch {
    if (!response.ok) {
      fail("upstream", `Cloudflare API повернув HTTP ${response.status} без JSON-відповіді.`, {
        hint: "Повторіть запит пізніше. Якщо помилка повторюється, перевірте стан Cloudflare Analytics.",
        detail: { httpStatus: response.status },
      });
    }
    fail("upstream", "Cloudflare API повернув некоректну JSON-відповідь.", {
      hint: "Повторіть запит пізніше.",
      detail: { httpStatus: response.status },
    });
  }

  const errors = cleanErrors(payload?.errors);
  const reason = reasonOf(errors);
  const detail: StatsErrorDetail = { httpStatus: response.status, errors };
  const authLike = errors.some((error) =>
    /auth|token|permission|forbidden|unauthor|9106|9107|9109|10000/i.test(`${error.code ?? ""} ${error.message}`),
  );

  if (!response.ok) {
    if (response.status === 401 || response.status === 403 || authLike) {
      fail(
        "auth",
        `Cloudflare відхилив токен (HTTP ${response.status})${reason ? `: ${reason}` : "."}`,
        {
          hint: "Перевірте, що CF_API_TOKEN чинний і має право Account → Account Analytics → Read, а CF_ACCOUNT_TAG належить цьому акаунту. Після зміни змінних у Pages потрібен повторний деплой.",
          detail,
        },
      );
    }
    if (response.status === 400) {
      fail(
        "query",
        `Cloudflare GraphQL (HTTP 400)${reason ? `: ${reason}` : ": невідома помилка запиту."}`,
        {
          hint: "Перевірте CF_ACCOUNT_TAG і CF_SITE_TAG. Якщо Cloudflare вказує на поле — оновіть запит у functions/_lib/cf.ts.",
          detail,
        },
      );
    }
    if (response.status === 429) {
      fail("rate_limited", `Cloudflare обмежив частоту запитів (HTTP 429)${reason ? `: ${reason}` : "."}`, {
        hint: "Зачекайте кілька хвилин і повторіть запит.",
        detail,
      });
    }
    fail(
      "upstream",
      `Cloudflare API (HTTP ${response.status})${reason ? `: ${reason}` : "."}`,
      {
        hint: "Повторіть запит пізніше. Якщо помилка повторюється, перевірте стан Cloudflare Analytics.",
        detail,
      },
    );
  }

  if (errors.length > 0) {
    fail(authLike ? "auth" : "query", `Cloudflare GraphQL: ${reason}`, {
      hint: authLike
        ? "Перевірте право Account → Account Analytics → Read у CF_API_TOKEN і відповідність CF_ACCOUNT_TAG."
        : "Перевірте CF_ACCOUNT_TAG, CF_SITE_TAG і назви полів у запиті.",
      detail,
    });
  }

  const account = payload?.data?.viewer?.accounts?.[0];
  if (!account) {
    fail("empty_account", "Cloudflare не повернув акаунт для цього CF_ACCOUNT_TAG.", {
      hint: "Перевірте, що CF_ACCOUNT_TAG — це Account ID (32 символи), а не Zone ID.",
      detail,
    });
  }

  const current = account.current ?? [];
  const previous = account.previous ?? [];
  return {
    rows: current.map(normalize),
    previousRows: previous.map(normalize),
    truncated: current.length >= 10000 || previous.length >= 10000,
  };
}
