export type Category =
  | "finance"
  | "work"
  | "housing"
  | "consumer"
  | "personal"
  | "household"
  | "appeals";
export type Locale = "uk" | "en" | "pl";
export type FieldType = "text" | "textarea" | "date" | "money" | "number" | "select" | "toggle";
export type FieldGroup = "parties" | "amount" | "dates" | "details";

export type SelectOption = {
  value: string;
};

export type DocumentField = {
  name: string;
  type: FieldType;
  required: boolean;
  group: FieldGroup;
  span?: 1 | 2;
  rows?: number;
  min?: number;
  step?: number;
  defaultValue?: string;
  options?: SelectOption[];
  autoComplete?: string;
  /** Показувати поле лише за певного значення іншого поля. */
  visibleWhen?: { name: string; equals: string };
  /** Показувати коротку підказку під назвою поля. */
  hint?: boolean;
  /** Не дозволяти дату пізніше сьогоднішньої. */
  maxDate?: "today";
  /** Інше поле, дата якого не може бути пізніше цього (відносне обмеження). */
  notAfter?: readonly string[];
  /** Інше поле, дата якого не може бути раніше цього (відносне обмеження). */
  notBefore?: readonly string[];
  /** Підставляти сьогоднішню дату (лише для дати самого документа). */
  autoToday?: boolean;
};

export type DocumentDefinition = {
  slug: string;
  category: Category;
  icon:
    | "wallet"
    | "hand-coins"
    | "palmtree"
    | "calendar-off"
    | "log-out"
    | "file-text"
    | "key-round"
    | "package-check"
    | "package-x"
    | "user-plus"
    | "arrow-left-right"
    | "shield-check"
    | "mail"
    | "file-search"
    | "badge-check"
    | "banknote"
    | "book-copy"
    | "clock"
    | "laptop"
    | "shield-off";
  fields: DocumentField[];
  /** Дата останнього перегляду шаблону — показується біля експорту. */
  revisionDate: string;
  dateRange?: [string, string];
};

export const CATEGORIES: Category[] = [
  "work",
  "finance",
  "housing",
  "consumer",
  "personal",
  "household",
  "appeals",
];

/** Порядок секцій у формі. */
export const FIELD_GROUPS: FieldGroup[] = ["parties", "amount", "dates", "details"];

const city: DocumentField = { name: "city", type: "text", required: true, group: "details", span: 1 };
const date: DocumentField = { name: "date", type: "date", required: true, group: "dates", span: 1, autoToday: true, maxDate: "today" };
// Акт можуть підписувати на майбутню дату передачі квартири.
const actDate: DocumentField = { name: "date", type: "date", required: true, group: "dates", span: 1, autoToday: true };
// Дата самої заяви/документа. Майбутні дати заборонені лише за потреби (див. docDateForbidsFuture).
const docDate: DocumentField = { name: "date", type: "date", required: true, group: "dates", span: 1, autoToday: true };
const amount: DocumentField = { name: "amount", type: "money", required: true, group: "amount", span: 1 };

/*
 * Дати документа не забороняємо «оптом»: заяви, розписку, акт і довіреність
 * люди часто готують наперед. Обмеження є лише там, де подія вже відбулася:
 * дата купівлі, дата події в пояснювальній, дата попередньої згоди.
 */

export const DOCUMENTS: DocumentDefinition[] = [
  {
    slug: "rozpyska-otrymannya-koshtiv",
    category: "finance",
    icon: "hand-coins",
    revisionDate: "2026-11-29",
    fields: [
      city,
      date,
      { name: "debtorName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "debtorPassport", type: "text", required: false, group: "parties", span: 2 },
      { name: "debtorAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "lenderName", type: "text", required: true, group: "parties", span: 2 },
      { name: "lenderPassport", type: "text", required: false, group: "parties", span: 2 },
      { name: "lenderAddress", type: "text", required: true, group: "details", span: 2 },
      amount,
      { name: "dueDate", type: "date", required: true, group: "dates", span: 1, notBefore: ["date"] },
    ],
    dateRange: ["date", "dueDate"],
  },
  {
    slug: "rozpyska-povernennya-borgu",
    category: "finance",
    icon: "wallet",
    revisionDate: "2026-11-29",
    fields: [
      city,
      date,
      { name: "lenderName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "debtorName", type: "text", required: true, group: "parties", span: 2 },
      amount,
      { name: "originalReceiptDate", type: "date", required: true, group: "dates", span: 1, maxDate: "today" },
      {
        name: "debtDocument",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "returned" }, { value: "impossible" }],
      },
      {
        name: "reason",
        type: "textarea",
        required: true,
        group: "details",
        span: 2,
        rows: 3,
        visibleWhen: { name: "debtDocument", equals: "impossible" },
      },
    ],
    dateRange: ["originalReceiptDate", "date"],
  },
  {
    slug: "zayava-na-vidpustku",
    category: "work",
    icon: "palmtree",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: false, group: "parties", span: 2, hint: true },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "days", type: "number", required: true, group: "dates", span: 1, min: 1, step: 1, hint: true },
      { name: "startDate", type: "date", required: true, group: "dates", span: 1 },
      { name: "endDate", type: "date", required: true, group: "dates", span: 1 },
      {
        name: "vacationYear",
        type: "text",
        required: false,
        group: "dates",
        span: 2,
        hint: true,
      },
    ],
    dateRange: ["startDate", "endDate"],
  },
  {
    slug: "zayava-vidpustka-za-vlasnyi-rakhunok",
    category: "work",
    icon: "calendar-off",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: false, group: "parties", span: 2, hint: true },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "days", type: "number", required: true, group: "dates", span: 1, min: 1, step: 1, hint: true },
      { name: "startDate", type: "date", required: true, group: "dates", span: 1 },
      { name: "endDate", type: "date", required: true, group: "dates", span: 1 },
      {
        name: "reason",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "family" }, { value: "other" }],
      },
    ],
    dateRange: ["startDate", "endDate"],
  },
  {
    slug: "zayava-pro-zvilnennya",
    category: "work",
    icon: "log-out",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "dismissalDate", type: "date", required: true, group: "dates", span: 1 },
    ],
  },
  {
    slug: "poyasnyuvalna-zapyska",
    category: "work",
    icon: "file-text",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: false, group: "parties", span: 2, hint: true },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "eventDate", type: "date", required: true, group: "dates", span: 1, maxDate: "today" },
      { name: "eventDescription", type: "textarea", required: true, group: "details", span: 2, rows: 3 },
      { name: "explanation", type: "textarea", required: true, group: "details", span: 2, rows: 4 },
    ],
  },
  {
    slug: "zayava-na-pryjom-na-robotu",
    category: "work",
    icon: "user-plus",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: false, group: "parties", span: 2, hint: true },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "position", type: "text", required: true, group: "parties", span: 2 },
      { name: "startDate", type: "date", required: true, group: "dates", span: 1 },
    ],
  },
  {
    slug: "zayava-pro-perevedennya",
    category: "work",
    icon: "arrow-left-right",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: false, group: "parties", span: 2, hint: true },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "currentPosition", type: "text", required: true, group: "parties", span: 2 },
      { name: "newPosition", type: "text", required: true, group: "parties", span: 2 },
      { ...docDate, name: "date" },
    ],
  },
  {
    slug: "akt-pryjomu-peredachi-kvartyry",
    category: "housing",
    icon: "key-round",
    revisionDate: "2026-11-29",
    fields: [
      city,
      actDate,
      { name: "landlordName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "tenantName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "apartmentAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "condition", type: "text", required: true, group: "details", span: 2, defaultValue: "задовільний" },
      { name: "electricityReading", type: "text", required: true, group: "details", span: 1 },
      { name: "waterReading", type: "text", required: true, group: "details", span: 1 },
      { name: "gasReading", type: "text", required: true, group: "details", span: 1 },
      { name: "property", type: "textarea", required: true, group: "details", span: 2, rows: 3 },
      { name: "defects", type: "textarea", required: true, group: "details", span: 2, rows: 3, defaultValue: "не виявлено" },
    ],
  },
  {
    slug: "pretenziya-tovar-nalezhnoi-yakosti",
    category: "consumer",
    icon: "package-check",
    revisionDate: "2026-11-29",
    fields: [
      { name: "sellerName", type: "text", required: true, group: "parties", span: 2, autoComplete: "organization" },
      { name: "sellerCode", type: "text", required: false, group: "parties", span: 2 },
      { name: "sellerAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "buyerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "buyerAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "buyerPhone", type: "text", required: true, group: "details", span: 1, autoComplete: "tel" },
      { name: "buyerEmail", type: "text", required: false, group: "details", span: 1, autoComplete: "email" },
      { name: "product", type: "textarea", required: true, group: "details", span: 2, rows: 2 },
      { name: "purchaseDate", type: "date", required: true, group: "dates", span: 1, maxDate: "today" },
      {
        name: "purchasedOnline",
        type: "toggle",
        required: false,
        group: "details",
        span: 2,
        defaultValue: "no",
        hint: true,
        options: [{ value: "yes" }, { value: "no" }],
      },
      {
        name: "receivedDate",
        type: "date",
        required: true,
        group: "dates",
        span: 1,
        maxDate: "today",
        notBefore: ["purchaseDate"],
        hint: true,
        visibleWhen: { name: "purchasedOnline", equals: "yes" },
      },
      amount,
      { name: "receiptDetails", type: "text", required: false, group: "details", span: 2, hint: true },
      {
        name: "reason",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [
          { value: "size" },
          { value: "color" },
          { value: "style" },
          { value: "dimensions" },
          { value: "other" },
        ],
      },
      { name: "exchangeFor", type: "text", required: true, group: "details", span: 2 },
      {
        name: "refundMethod",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "cash" }, { value: "card" }, { value: "iban" }],
      },
    ],
  },
  {
    slug: "pretenziya-tovar-nenalezhnoi-yakosti",
    category: "consumer",
    icon: "package-x",
    revisionDate: "2026-11-29",
    fields: [
      { name: "sellerName", type: "text", required: true, group: "parties", span: 2, autoComplete: "organization" },
      { name: "sellerCode", type: "text", required: false, group: "parties", span: 2 },
      { name: "sellerAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "buyerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "buyerAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "buyerPhone", type: "text", required: true, group: "details", span: 1, autoComplete: "tel" },
      { name: "buyerEmail", type: "text", required: false, group: "details", span: 1, autoComplete: "email" },
      { name: "product", type: "text", required: true, group: "details", span: 2 },
      { name: "purchaseDate", type: "date", required: true, group: "dates", span: 1, maxDate: "today" },
      { name: "purchasedOnline", type: "toggle", required: false, group: "details", span: 2, defaultValue: "no", hint: true, options: [{ value: "yes" }, { value: "no" }] },
      {
        name: "receivedDate",
        type: "date",
        required: true,
        group: "dates",
        span: 1,
        maxDate: "today",
        notBefore: ["purchaseDate"],
        hint: true,
        visibleWhen: { name: "purchasedOnline", equals: "yes" },
      },
      amount,
      { name: "receiptDetails", type: "text", required: false, group: "details", span: 2, hint: true },
      { name: "defectDescription", type: "textarea", required: true, group: "details", span: 2, rows: 4 },
      {
        name: "demand",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [
          { value: "repair" },
          { value: "price" },
          { value: "exchange" },
          { value: "refund" },
        ],
        hint: true,
      },
      { name: "warrantyTerm", type: "text", required: false, group: "details", span: 2, hint: true },
    ],
  },
  {
    slug: "zgoda-na-obrobku-personalnyh-danyh",
    category: "personal",
    icon: "shield-check",
    revisionDate: "2026-11-29",
    fields: [
      { name: "subjectName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "owner", type: "text", required: true, group: "parties", span: 2, autoComplete: "organization" },
      { name: "ownerAddress", type: "text", required: true, group: "parties", span: 2 },
      { ...docDate, name: "date" },
      { name: "dataList", type: "textarea", required: true, group: "details", span: 2, rows: 3 },
      { name: "purpose", type: "textarea", required: true, group: "details", span: 2, rows: 3 },
      { name: "term", type: "text", required: true, group: "details", span: 2 },
    ],
  },
  {
    slug: "dovirenist-na-otrymannya-korespondentsiyi",
    category: "household",
    icon: "mail",
    revisionDate: "2026-11-29",
    fields: [
      city,
      docDate,
      { name: "principalName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "principalPassport", type: "text", required: true, group: "parties", span: 2 },
      { name: "principalAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "representativeName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "representativePassport", type: "text", required: true, group: "parties", span: 2 },
      { name: "representativeAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "documents", type: "textarea", required: true, group: "details", span: 2, rows: 3 },
      { name: "institution", type: "text", required: true, group: "details", span: 2 },
      { name: "validUntil", type: "date", required: true, group: "dates", span: 1 },
    ],
  },
  {
    slug: "zapyt-na-publichnu-informatsiyu",
    category: "appeals",
    icon: "file-search",
    revisionDate: "2026-11-29",
    fields: [
      { name: "authorityName", type: "text", required: true, group: "parties", span: 2, autoComplete: "organization" },
      { name: "authorityAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "applicantAddress", type: "text", required: true, group: "details", span: 2 },
      { name: "applicantEmail", type: "text", required: false, group: "details", span: 1, autoComplete: "email" },
      { name: "applicantPhone", type: "text", required: false, group: "details", span: 1, autoComplete: "tel" },
      { name: "infoRequested", type: "textarea", required: true, group: "details", span: 2, rows: 4 },
      {
        name: "preferredForm",
        type: "select",
        required: true,
        group: "details",
        span: 1,
        options: [{ value: "electronic" }, { value: "paper" }, { value: "copy" }],
      },
      {
        name: "deliveryMethod",
        type: "select",
        required: true,
        group: "details",
        span: 1,
        options: [{ value: "email" }, { value: "post" }, { value: "inPerson" }],
      },
      docDate,
    ],
  },
  {
    slug: "zayava-pro-vydachu-kharakterystyky",
    category: "work",
    icon: "badge-check",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      {
        name: "purpose",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "court" }, { value: "military" }, { value: "study" }, { value: "other" }],
      },
      {
        name: "purposeDetails",
        type: "text",
        required: true,
        group: "details",
        span: 2,
        visibleWhen: { name: "purpose", equals: "other" },
      },
      {
        name: "deliveryMethod",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "inPerson" }, { value: "post" }, { value: "email" }],
      },
      docDate,
    ],
  },
  {
    slug: "zayava-pro-vydachu-dovidky-pro-dokhody",
    category: "work",
    icon: "banknote",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: false, group: "parties", span: 2, hint: true },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "period", type: "text", required: true, group: "details", span: 2 },
      {
        name: "purpose",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "bank" }, { value: "social" }, { value: "subsidy" }, { value: "other" }],
      },
      { name: "copies", type: "number", required: true, group: "details", span: 1, min: 1, step: 1, defaultValue: "1" },
      docDate,
    ],
  },
  {
    slug: "zayava-pro-vydachu-kopiyi-trudovoyi-knyzhky",
    category: "work",
    icon: "book-copy",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "dismissalDate", type: "date", required: true, group: "dates", span: 1 },
      {
        name: "whatToIssue",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "employment" }, { value: "order" }, { value: "both" }],
      },
      docDate,
    ],
  },
  {
    slug: "zayava-pro-nepovnyi-robochyi-chas",
    category: "work",
    icon: "clock",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "hoursPerDay", type: "number", required: true, group: "details", span: 1, min: 1, step: 1 },
      { name: "daysPerWeek", type: "number", required: true, group: "details", span: 1, min: 1, step: 1 },
      { name: "startDate", type: "date", required: true, group: "dates", span: 1 },
      { name: "reason", type: "textarea", required: false, group: "details", span: 2, rows: 3, hint: true },
      docDate,
    ],
  },
  {
    slug: "zayava-pro-dystantsiynu-robotu",
    category: "work",
    icon: "laptop",
    revisionDate: "2026-11-29",
    fields: [
      { name: "company", type: "text", required: true, group: "parties", span: 2 },
      { name: "managerName", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantPosition", type: "text", required: true, group: "parties", span: 2 },
      { name: "applicantName", type: "text", required: true, group: "parties", span: 2 },
      { name: "startDate", type: "date", required: true, group: "dates", span: 1 },
      { name: "workplace", type: "text", required: true, group: "details", span: 2 },
      { name: "communication", type: "text", required: true, group: "details", span: 2 },
      docDate,
    ],
  },
  {
    slug: "zayava-pro-vidklykannya-zhody-na-obrobku-danyh",
    category: "personal",
    icon: "shield-off",
    revisionDate: "2026-11-29",
    fields: [
      { name: "subjectName", type: "text", required: true, group: "parties", span: 2, autoComplete: "name" },
      { name: "owner", type: "text", required: true, group: "parties", span: 2, autoComplete: "organization" },
      { name: "ownerAddress", type: "text", required: false, group: "details", span: 2 },
      { name: "consentDate", type: "date", required: true, group: "dates", span: 1, maxDate: "today" },
      { name: "dataList", type: "textarea", required: true, group: "details", span: 2, rows: 3 },
      {
        name: "action",
        type: "select",
        required: true,
        group: "details",
        span: 2,
        options: [{ value: "stop" }, { value: "delete" }, { value: "both" }],
      },
      docDate,
    ],
  },
];

export const DOCUMENT_BY_SLUG = new Map(DOCUMENTS.map((doc) => [doc.slug, doc]));

export function getDocument(slug: string): DocumentDefinition | undefined {
  return DOCUMENT_BY_SLUG.get(slug);
}

export function documentsByCategory(category: Category): DocumentDefinition[] {
  return DOCUMENTS.filter((doc) => doc.category === category);
}

/** Чи видиме поле за поточних значень (умовні поля не валідуємо й не показуємо). */
export function isFieldVisible(field: DocumentField, values: Record<string, string>): boolean {
  if (!field.visibleWhen) return true;
  return values[field.visibleWhen.name] === field.visibleWhen.equals;
}

/** Дата, якою заповнюються поля типу date за замовчуванням. */
export function todayIso(): string {
  // Дата за Києвом, щоб сервер і браузер однаково заповнювали поле.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Початкові значення форми для конкретного документа. */
export function initialValues(doc: DocumentDefinition): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of doc.fields) {
    // Дата самого документа — сьогодні; строки, дати подій і купівлі лишаємо
    // порожніми, щоб форма не підставляла юридично значущу дату за користувача.
    if (field.type === "date") values[field.name] = field.autoToday ? todayIso() : "";
    else values[field.name] = field.defaultValue ?? "";
  }
  return values;
}