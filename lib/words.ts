const ONES_M = ["", "один", "два", "три", "чотири", "п'ять", "шість", "сім", "вісім", "дев'ять"];
const ONES_F = ["", "одна", "дві", "три", "чотири", "п'ять", "шість", "сім", "вісім", "дев'ять"];
const TEENS = [
  "десять", "одинадцять", "дванадцять", "тринадцять", "чотирнадцять",
  "п'ятнадцять", "шістнадцять", "сімнадцять", "вісімнадцять", "дев'ятнадцять",
];
const TENS = ["", "", "двадцять", "тридцять", "сорок", "п'ятдесят", "шістдесят", "сімдесят", "вісімдесят", "дев'яносто"];
const HUNDREDS = ["", "сто", "двісті", "триста", "чотириста", "п'ятсот", "шістсот", "сімсот", "вісімсот", "дев'ятсот"];

const SCALES = [
  { one: "тисяча", few: "тисячі", many: "тисяч", feminine: true },
  { one: "мільйон", few: "мільйони", many: "мільйонів", feminine: false },
  { one: "мільярд", few: "мільярди", many: "мільярдів", feminine: false },
] as const;

/** Українське відмінювання числівників: 1 гривня, 2 гривні, 5 гривень. */
export function pluralUk(value: number, one: string, few: string, many: string): string {
  const n = Math.abs(Math.trunc(value));
  const lastTwo = n % 100;
  const last = n % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

function underThousand(value: number, feminine: boolean): string {
  const words: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds > 0) words.push(HUNDREDS[hundreds]);
  if (rest >= 10 && rest < 20) {
    words.push(TEENS[rest - 10]);
  } else {
    const tens = Math.floor(rest / 10);
    if (tens > 0) words.push(TENS[tens]);
    const ones = rest % 10;
    if (ones > 0) words.push((feminine ? ONES_F : ONES_M)[ones]);
  }
  return words.join(" ");
}

/** Ціле число словами; feminine — для жіночого роду (гривня, тисяча, копійка). */
export function integerToUkrainianWords(value: number, feminine = false): string {
  if (!Number.isFinite(value) || value < 0) return "";
  const n = Math.floor(value);
  if (n === 0) return "нуль";

  const groups: number[] = [];
  let rest = n;
  while (rest > 0) {
    groups.push(rest % 1000);
    rest = Math.floor(rest / 1000);
  }

  const parts: string[] = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index];
    if (group === 0) continue;
    if (index === 0) {
      parts.push(underThousand(group, feminine));
      continue;
    }
    const scale = SCALES[index - 1];
    if (!scale) return String(n);
    parts.push(
      `${underThousand(group, scale.feminine)} ${pluralUk(group, scale.one, scale.few, scale.many)}`,
    );
  }
  return parts.filter(Boolean).join(" ");
}

/** Розбір суми з комою або крапкою, з пробілами як розділювачами тисяч. */
export function parseAmount(value: string): number | null {
  const normalized = value.trim().replace(/[\s\u00A0]/g, "").replace(",", ".");
  if (!normalized) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}

/** Формат суми для документа: 1 234,56. */
export function formatUAHAmount(value: number | string): string {
  const numeric = typeof value === "number" ? value : parseAmount(value);
  if (numeric === null || !Number.isFinite(numeric)) return "0,00";
  const [integer, decimals] = numeric.toFixed(2).split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return `${grouped},${decimals}`;
}

/** Сума прописом українською: 1234,56 → одна тисяча ... гривні 56 копійок. */
export function amountInWordsUAH(value: number | string): string {
  const numeric = typeof value === "number" ? value : parseAmount(value);
  if (numeric === null || !Number.isFinite(numeric)) {
    return "нуль гривень 00 копійок";
  }
  const kopecks = Math.round(numeric * 100);
  const hryvnias = Math.floor(kopecks / 100);
  const kop = kopecks % 100;
  return [
    integerToUkrainianWords(hryvnias, true),
    pluralUk(hryvnias, "гривня", "гривні", "гривень"),
    String(kop).padStart(2, "0"),
    pluralUk(kop, "копійка", "копійки", "копійок"),
  ].join(" ");
}

export type CurrencyCode = "UAH" | "USD" | "EUR";
export type WordsLocale = "uk" | "en" | "pl";

const EN_ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = [
  { one: "thousand", many: "thousand" },
  { one: "million", many: "million" },
  { one: "billion", many: "billion" },
];

function underThousandEn(value: number): string {
  const words: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds > 0) words.push(`${EN_ONES[hundreds]} hundred`);
  if (rest > 0) {
    if (words.length > 0) words.push("and");
    if (rest < 20) words.push(EN_ONES[rest]);
    else {
      const tens = Math.floor(rest / 10);
      const ones = rest % 10;
      words.push(ones > 0 ? `${EN_TENS[tens]}-${EN_ONES[ones]}` : EN_TENS[tens]);
    }
  }
  return words.join(" ");
}

function integerToEnglishWords(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "";
  const n = Math.floor(value);
  if (n === 0) return "zero";
  const groups: number[] = [];
  let rest = n;
  while (rest > 0) {
    groups.push(rest % 1000);
    rest = Math.floor(rest / 1000);
  }
  const parts: string[] = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index];
    if (group === 0) continue;
    if (index === 0) parts.push(underThousandEn(group));
    else {
      const scale = EN_SCALES[index - 1];
      if (!scale) return String(n);
      parts.push(`${underThousandEn(group)} ${group === 1 ? scale.one : scale.many}`);
    }
  }
  return parts.filter(Boolean).join(" ");
}

const PL_ONES = ["", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć"];
const PL_TEENS = ["dziesięć", "jedenaście", "dwanaście", "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście"];
const PL_TENS = ["", "", "dwadzieścia", "trzydzieści", "czterdzieści", "pięćdziesiąt", "sześćdziesiąt", "siedemdziesiąt", "osiemdziesiąt", "dziewięćdziesiąt"];
const PL_HUNDREDS = ["", "sto", "dwieście", "trzysta", "czterysta", "pięćset", "sześćset", "siedemset", "osiemset", "dziewięćset"];

function pluralPl(value: number, one: string, few: string, many: string): string {
  const n = Math.abs(Math.trunc(value));
  if (n === 1) return one;
  const lastTwo = n % 100;
  const last = n % 10;
  if (lastTwo >= 12 && lastTwo <= 14) return many;
  if (last >= 2 && last <= 4) return few;
  return many;
}

function underThousandPl(value: number): string {
  const words: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds > 0) words.push(PL_HUNDREDS[hundreds]);
  if (rest >= 10 && rest < 20) words.push(PL_TEENS[rest - 10]);
  else {
    const tens = Math.floor(rest / 10);
    if (tens > 0) words.push(PL_TENS[tens]);
    const ones = rest % 10;
    if (ones > 0) words.push(PL_ONES[ones]);
  }
  return words.join(" ");
}

function integerToPolishWords(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "";
  const n = Math.floor(value);
  if (n === 0) return "zero";
  const scales = [
    { one: "tysiąc", few: "tysiące", many: "tysięcy" },
    { one: "milion", few: "miliony", many: "milionów" },
    { one: "miliard", few: "miliardy", many: "miliardów" },
  ];
  const groups: number[] = [];
  let rest = n;
  while (rest > 0) {
    groups.push(rest % 1000);
    rest = Math.floor(rest / 1000);
  }
  const parts: string[] = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index];
    if (group === 0) continue;
    if (index === 0) parts.push(underThousandPl(group));
    else {
      const scale = scales[index - 1];
      if (!scale) return String(n);
      parts.push(`${underThousandPl(group)} ${pluralPl(group, scale.one, scale.few, scale.many)}`);
    }
  }
  return parts.filter(Boolean).join(" ");
}

/** Сума прописом для валюти рахунку: гривні/долари/євро та копійки/центи. */
export function amountInWordsCurrency(
  value: number | string,
  currency: CurrencyCode,
  locale: WordsLocale = "uk",
): string {
  if (locale === "en") {
    const numeric = typeof value === "number" ? value : parseAmount(value);
    const safe = numeric === null || !Number.isFinite(numeric) ? 0 : numeric;
    const minor = Math.round(safe * 100);
    const whole = Math.floor(minor / 100);
    const cents = minor % 100;
    const wholeName = currency === "UAH"
      ? whole === 1 ? "hryvnia" : "hryvnias"
      : currency === "USD"
        ? whole === 1 ? "US dollar" : "US dollars"
        : whole === 1 ? "euro" : "euros";
    const centName = currency === "UAH" ? (cents === 1 ? "kopeck" : "kopecks") : cents === 1 ? "cent" : "cents";
    return `${integerToEnglishWords(whole)} ${wholeName} and ${String(cents).padStart(2, "0")} ${centName}`;
  }
  if (locale === "pl") {
    const numeric = typeof value === "number" ? value : parseAmount(value);
    const safe = numeric === null || !Number.isFinite(numeric) ? 0 : numeric;
    const minor = Math.round(safe * 100);
    const whole = Math.floor(minor / 100);
    const cents = minor % 100;
    const wholeName = currency === "UAH"
      ? pluralPl(whole, "hrywna", "hrywny", "hrywien")
      : currency === "USD"
        ? pluralPl(whole, "dolar amerykański", "dolary amerykańskie", "dolarów amerykańskich")
        : "euro";
    const centName = currency === "UAH"
      ? pluralPl(cents, "kopiejka", "kopiejki", "kopiejek")
      : pluralPl(cents, "cent", "centy", "centów");
    return `${integerToPolishWords(whole)} ${wholeName} ${String(cents).padStart(2, "0")} ${centName}`;
  }
  const numeric = typeof value === "number" ? value : parseAmount(value);
  const safe = numeric === null || !Number.isFinite(numeric) ? 0 : numeric;
  const minor = Math.round(safe * 100);
  const whole = Math.floor(minor / 100);
  const cents = minor % 100;
  const feminine = currency === "UAH";
  const wholeName =
    currency === "UAH"
      ? pluralUk(whole, "гривня", "гривні", "гривень")
      : currency === "USD"
        ? pluralUk(whole, "долар США", "долари США", "доларів США")
        : "євро";
  const centName =
    currency === "UAH"
      ? pluralUk(cents, "копійка", "копійки", "копійок")
      : pluralUk(cents, "цент", "центи", "центів");
  return [integerToUkrainianWords(whole, feminine), wholeName, String(cents).padStart(2, "0"), centName].join(" ");
}
