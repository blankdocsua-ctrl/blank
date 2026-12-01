import { todayIso, type DocumentDefinition } from "@/lib/documents";
import { daysBetweenIso, formatUADate } from "@/lib/date";
import { amountInWordsUAH, formatUAHAmount, parseAmount, pluralUk } from "@/lib/words";

export type DocumentBlock =
  | { kind: "title"; text: string }
  | { kind: "meta"; text: string }
  | { kind: "header"; lines: string[] }
  | { kind: "paragraph"; text: string }
  | { kind: "signatures"; lead?: string; items: { text: string; hint?: string }[] };

export type DocumentModel = {
  blocks: DocumentBlock[];
};

const LINE = "____________________";
const LONG_LINE = "________________________________________";

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

function valueOr(value: string | undefined, fallback = LINE): string {
  return clean(value) || fallback;
}

function noTrailingDot(value: string | undefined, fallback = "________"): string {
  const text = clean(value) || fallback;
  return text.replace(/[.]+$/, "");
}

function money(values: Record<string, string>): { shown: string; words: string } {
  const amount = parseAmount(values.amount ?? "");
  if (amount === null || amount <= 0) {
    return { shown: "____________", words: "________________________" };
  }
  return { shown: formatUAHAmount(amount), words: amountInWordsUAH(amount) };
}

/** «1 календарний день», «2 календарні дні», «5 календарних днів». */
function calendarDays(value: string | undefined): string {
  const raw = clean(value);
  const count = Number(raw);
  if (!raw || !Number.isInteger(count) || count <= 0) {
    return `${valueOr(value, "____")} календарних днів`;
  }
  return `${count} ${pluralUk(count, "календарний день", "календарні дні", "календарних днів")}`;
}

function signatureDate(): string {
  return formatUADate(todayIso());
}

/** Дата в реченні: «27 листопада 2026 року», а не «27 листопада 2026 р.». */
function formatUADateProse(value: string): string {
  const formatted = formatUADate(value);
  return formatted.endsWith(" р.") ? `${formatted.slice(0, -2)}року` : formatted;
}

function applicationHeader(
  company: string,
  manager: string,
  applicant: string,
  position?: string,
): DocumentBlock {
  const role = clean(position);
  return {
    kind: "header",
    lines: [
      `Керівнику ${valueOr(company)}`,
      valueOr(manager),
      `від ${role ? `${role} ` : ""}${valueOr(applicant)}`,
    ],
  };
}

/** Фрази для вимоги: у формі — короткі назви, у документі — граматично узгоджені. */
const QUALITY_REASON: Record<string, string> = {
  size: "розміром",
  color: "кольором",
  style: "фасоном",
  dimensions: "габаритами",
  other: "іншою причиною",
};

const REFUND_METHOD: Record<string, string> = {
  cash: "готівкою",
  card: "зарахування на картку",
  iban: "переказ на банківський рахунок IBAN",
};

const DEFECT_DEMAND: Record<string, string> = {
  repair: "безоплатного усунення недоліків",
  price: "пропорційного зменшення ціни",
  exchange: "заміни на аналогічний товар",
  refund: "розірвання договору і повернення коштів",
};

/** Централізована побудова документа: один макет для прев'ю, PDF і DOCX. */
export function buildDocumentModel(
  doc: DocumentDefinition,
  values: Record<string, string>,
): DocumentModel {
  const date = formatUADate(values.date ?? "");
  const city = valueOr(values.city, "________");

  switch (doc.slug) {
    case "rozpyska-otrymannya-koshtiv": {
      const sum = money(values);
      return {
        blocks: [
          { kind: "title", text: "РОЗПИСКА" },
          { kind: "meta", text: `м. ${city}, ${date}` },
          {
            kind: "paragraph",
            text: `Я, ${valueOr(values.debtorName)} (документ, що посвідчує особу: ${valueOr(values.debtorPassport)}), зареєстрований(а) за адресою ${noTrailingDot(valueOr(values.debtorAddress, LONG_LINE))}, отримав(ла) від ${valueOr(values.lenderName)} (документ, що посвідчує особу: ${valueOr(values.lenderPassport)}), зареєстрованого(ї) за адресою ${noTrailingDot(valueOr(values.lenderAddress, LONG_LINE))}, у борг (позику) грошові кошти в сумі ${sum.shown} грн (${sum.words}). Позика є безпроцентною. Зобов'язуюся повернути вказану суму в повному обсязі до ${formatUADateProse(values.dueDate ?? "")}. Гроші отримав(ла) повністю, претензій не маю.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${valueOr(values.debtorName)} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "rozpyska-povernennya-borgu": {
      const sum = money(values);
      const returnSentence =
        values.debtDocument === "impossible"
          ? `Повернути борговий документ неможливо з причини: ${noTrailingDot(values.reason)}.`
          : values.debtDocument === "returned"
            ? "Борговий документ (розписку) повернуто боржнику."
            : "Борговий документ (розписку): ________.";
      return {
        blocks: [
          { kind: "title", text: "РОЗПИСКА про повернення боргу" },
          { kind: "meta", text: `м. ${city}, ${date}` },
          {
            kind: "paragraph",
            text: `Я, ${valueOr(values.lenderName)}, отримав(ла) від ${valueOr(values.debtorName)} кошти в сумі ${sum.shown} грн (${sum.words}) як повернення боргу за розпискою від ${formatUADateProse(values.originalReceiptDate ?? "")}. Боргові зобов'язання виконані повністю, претензій не маю. ${returnSentence}`,
          },
          {
            kind: "signatures",
            items: [{ text: `${valueOr(values.lenderName)} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-na-vidpustku": {
      const vacationYear = clean(values.vacationYear);
      const yearClause = vacationYear ? ` за робочий рік ${noTrailingDot(vacationYear)}` : "";
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Прошу надати мені щорічну основну відпустку${yearClause} тривалістю ${calendarDays(values.days)} з ${formatUADateProse(values.startDate ?? "")} по ${formatUADateProse(values.endDate ?? "")}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-vidpustka-za-vlasnyi-rakhunok": {
      const reason =
        values.reason === "other"
          ? "з інших поважних причин"
          : "за сімейними обставинами";
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Прошу надати мені відпустку без збереження заробітної плати ${reason} тривалістю ${calendarDays(values.days)} з ${formatUADateProse(values.startDate ?? "")} по ${formatUADateProse(values.endDate ?? "")}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-zvilnennya": {
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Прошу звільнити мене з посади ${valueOr(values.applicantPosition)} за власним бажанням з ${formatUADateProse(values.dismissalDate ?? "")}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "poyasnyuvalna-zapyska": {
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ПОЯСНЮВАЛЬНА ЗАПИСКА" },
          {
            kind: "paragraph",
            text: `${formatUADateProse(values.eventDate ?? "")} мало місце: ${noTrailingDot(values.eventDescription)}. Пояснюю: ${noTrailingDot(values.explanation)}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-na-pryjom-na-robotu": {
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Прошу прийняти мене на посаду ${valueOr(values.position)} з ${formatUADateProse(values.startDate ?? "")}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-perevedennya": {
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.currentPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Прошу перевести мене з посади ${valueOr(values.currentPosition)} на посаду ${valueOr(values.newPosition)} з ${formatUADateProse(values.date ?? "")}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "akt-pryjomu-peredachi-kvartyry": {
      const landlord = valueOr(values.landlordName);
      const tenant = valueOr(values.tenantName);
      const defects = clean(values.defects);
      const noDefects =
        !defects || /^(не виявлено|відсутні|немає|нема)( недоліків)?[.!]?$/i.test(defects);
      const defectSentence = noDefects
        ? "Сторони претензій щодо стану квартири не мають."
        : "Виявлені недоліки зафіксовано в цьому акті; сторони підтверджують, що інших претензій щодо стану квартири немає.";
      return {
        blocks: [
          { kind: "title", text: "АКТ прийому-передачі квартири" },
          { kind: "meta", text: `м. ${city}, ${date}` },
          {
            kind: "paragraph",
            text: `${landlord} передав(ла), а ${tenant} прийняв(ла) квартиру за адресою ${valueOr(values.apartmentAddress, LONG_LINE)}. Стан квартири: ${valueOr(values.condition)}. Показники лічильників: електроенергія — ${valueOr(values.electricityReading)}, вода — ${valueOr(values.waterReading)}, газ — ${valueOr(values.gasReading)}. Майно та меблі: ${noTrailingDot(values.property)}. Недоліки: ${noDefects ? "не виявлено" : noTrailingDot(defects)}. ${defectSentence}`,
          },
          {
            kind: "signatures",
            lead: "Підписи:",
            items: [
              { text: `${landlord} ______`, hint: "(підпис)" },
              { text: `${tenant} ______`, hint: "(підпис)" },
            ],
          },
        ],
      };
    }

    case "pretenziya-tovar-nalezhnoi-yakosti": {
      const sum = money(values);
      const reason = QUALITY_REASON[values.reason] ?? "________";
      const refundMethod = REFUND_METHOD[values.refundMethod] ?? "________";
      const receipt = clean(values.receiptDetails);
      const email = clean(values.buyerEmail);
      const receiptNote = receipt ? ` (чек або інший документ: ${receipt})` : "";
      const online = values.purchasedOnline === "yes";
      const receivedDate = clean(values.receivedDate);
      const referenceDate = online ? receivedDate || values.purchaseDate || "" : values.purchaseDate || "";
      const elapsed = referenceDate ? daysBetweenIso(referenceDate, todayIso()) : null;
      const timing = elapsed === null
        ? ""
        : elapsed > 14
          ? `Заяву подаю після 14 днів ${online ? "з дня отримання товару" : "з дня купівлі"}. Якщо продавець установив довший строк обміну, прошу застосувати його.`
          : `Заяву подаю в межах 14 днів, не рахуючи ${online ? "дня отримання товару" : "дня купівлі"}.`;
      const receivedNote = online && receivedDate ? ` Товар отримано ${formatUADateProse(receivedDate)}.` : "";
      const preserved = `Товар не використовувався; товарний вигляд, пломби, ярлики${receipt ? " та розрахунковий документ" : ""} збережено.`;
      return {
        blocks: [
          {
            kind: "header",
            lines: [
              `Продавцю: ${valueOr(values.sellerName)}`,
              ...(clean(values.sellerCode) ? [`ЄДРПОУ/РНОКПП: ${clean(values.sellerCode)}`] : []),
              `Адреса продавця: ${valueOr(values.sellerAddress, LONG_LINE)}`,
              `Від: ${valueOr(values.buyerName)}`,
              `Адреса: ${valueOr(values.buyerAddress, LONG_LINE)}`,
              `Телефон: ${valueOr(values.buyerPhone)}`,
              ...(email ? [`E-mail: ${email}`] : []),
            ],
          },
          {
            kind: "title",
            text: "ЗАЯВА про обмін товару належної якості, а за відсутності аналогічного — про повернення коштів",
          },
          {
            kind: "paragraph",
            text: `${formatUADateProse(values.purchaseDate ?? "")} я придбав(ла) у вас товар: ${noTrailingDot(values.product)} вартістю ${sum.shown} грн${receiptNote}.${receivedNote} Товар належної якості, недоліків не має, але не підійшов за ${reason}. ${preserved} Товар не входить до переліку товарів, затвердженого постановою Кабінету Міністрів України від 19.03.1994 №172.${timing ? ` ${timing}` : ""} Керуючись ст.9 Закону України «Про захист прав споживачів», ПРОШУ: 1) прийняти товар і обміняти на аналогічний товар: ${noTrailingDot(values.exchangeFor)}; 2) якщо аналогічного товару немає у продажу — розірвати договір і повернути ${sum.shown} грн у день розірвання, але не пізніше 7 днів. Спосіб повернення: ${refundMethod}.${receipt ? " Додаток: копія чека або іншого розрахункового документа." : ""}`,
          },
          {
            kind: "signatures",
            items: [
              {
                text: `${signatureDate()} ____________`,
                hint: "(підпис)",
              },
            ],
          },
        ],
      };
    }

    case "pretenziya-tovar-nenalezhnoi-yakosti": {
      const sum = money(values);
      const demand = DEFECT_DEMAND[values.demand] ?? "________";
      const warranty = clean(values.warrantyTerm);
      const receipt = clean(values.receiptDetails);
      const email = clean(values.buyerEmail);
      const receiptNote = receipt ? ` (чек або інший документ: ${receipt})` : "";
      const online = values.purchasedOnline === "yes";
      const receivedDate = clean(values.receivedDate);
      const receivedNote = online && receivedDate ? ` Товар отримано ${formatUADateProse(receivedDate)}.` : "";
      return {
        blocks: [
          {
            kind: "header",
            lines: [
              `Продавцю: ${valueOr(values.sellerName)}`,
              ...(clean(values.sellerCode) ? [`ЄДРПОУ/РНОКПП: ${clean(values.sellerCode)}`] : []),
              `Адреса продавця: ${valueOr(values.sellerAddress, LONG_LINE)}`,
              ...(warranty ? [`Гарантійний строк: ${warranty}`] : []),
              `Від: ${valueOr(values.buyerName)}`,
              `Адреса: ${valueOr(values.buyerAddress, LONG_LINE)}`,
              `Телефон: ${valueOr(values.buyerPhone)}`,
              ...(email ? [`E-mail: ${email}`] : []),
            ],
          },
          { kind: "title", text: "ПРЕТЕНЗІЯ" },
          {
            kind: "paragraph",
            text: `${formatUADateProse(values.purchaseDate ?? "")} я придбав(ла) у вас товар: ${noTrailingDot(values.product)} вартістю ${sum.shown} грн${receiptNote}.${receivedNote} Під час використання виявлено такі недоліки: ${noTrailingDot(values.defectDescription)}. Відповідно до ст.8 Закону України «Про захист прав споживачів» вимагаю ${demand} у встановлений законом строк.${receipt ? " Додаток: копія чека або іншого розрахункового документа." : ""}`,
          },
          {
            kind: "signatures",
            items: [
              {
                text: `${signatureDate()} ____________`,
                hint: "(підпис)",
              },
            ],
          },
        ],
      };
    }

    case "zgoda-na-obrobku-personalnyh-danyh": {
      return {
        blocks: [
          { kind: "title", text: "ЗГОДА на обробку персональних даних" },
          {
            kind: "paragraph",
            text: `Я, ${valueOr(values.subjectName)}, відповідно до Закону України «Про захист персональних даних» від 01.06.2010 №2297\u2011VI, даю згоду володільцю персональних даних: ${valueOr(values.owner)} (адреса: ${valueOr(values.ownerAddress, LONG_LINE)}) на обробку моїх персональних даних. Перелік даних: ${noTrailingDot(values.dataList)}. Мета обробки: ${noTrailingDot(values.purpose)}. Обробка включає збирання, зберігання, використання, знеособлення та знищення персональних даних. Строк обробки: ${noTrailingDot(values.term)}. Я маю право відкликати цю згоду, надіславши володільцю письмову заяву.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "dovirenist-na-otrymannya-korespondentsiyi": {
      const representative = valueOr(values.representativeName);
      return {
        blocks: [
          { kind: "title", text: "ДОВІРЕНІСТЬ" },
          { kind: "meta", text: `м. ${city}, ${date}` },
          {
            kind: "paragraph",
            text: `Я, ${valueOr(values.principalName)} (документ, що посвідчує особу: ${valueOr(values.principalPassport)}), зареєстрований(а) за адресою ${noTrailingDot(valueOr(values.principalAddress, LONG_LINE))}, цим уповноважую ${representative} (документ, що посвідчує особу: ${valueOr(values.representativePassport)}), зареєстрованого(а) за адресою ${noTrailingDot(valueOr(values.representativeAddress, LONG_LINE))}, отримувати від мого імені: ${noTrailingDot(values.documents)}. Отримання здійснюється в ${noTrailingDot(valueOr(values.institution))}. Довіреність дійсна до ${formatUADateProse(values.validUntil ?? "")}. Довіреність видана без права передоручення.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${valueOr(values.principalName)} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zapyt-na-publichnu-informatsiyu": {
      const email = clean(values.applicantEmail);
      const phone = clean(values.applicantPhone);
      const form =
        values.preferredForm === "paper"
          ? "у паперовій формі"
          : values.preferredForm === "copy"
            ? "у вигляді копій документів"
            : "в електронній формі";
      const delivery =
        values.deliveryMethod === "post"
          ? "поштою на вказану адресу"
          : values.deliveryMethod === "inPerson"
            ? "особисто"
            : "на електронну пошту";
      return {
        blocks: [
          {
            kind: "header",
            lines: [
              `Розпоряднику: ${valueOr(values.authorityName)}`,
              `Адреса: ${valueOr(values.authorityAddress, LONG_LINE)}`,
              `Від: ${valueOr(values.applicantName)}`,
              `Адреса: ${valueOr(values.applicantAddress, LONG_LINE)}`,
              ...(email ? [`E-mail: ${email}`] : []),
              ...(phone ? [`Телефон: ${phone}`] : []),
            ],
          },
          { kind: "title", text: "ЗАПИТ на отримання публічної інформації" },
          {
            kind: "paragraph",
            text: `Відповідно до ст. 19 Закону України «Про доступ до публічної інформації» прошу надати таку публічну інформацію: ${noTrailingDot(values.infoRequested)}. Бажана форма надання інформації: ${form}. Спосіб отримання відповіді: ${delivery}. Відповідь прошу надати у строк, встановлений законом.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-vydachu-kharakterystyky": {
      const purpose =
        values.purpose === "court"
          ? "суду"
          : values.purpose === "military"
            ? "територіального центру комплектування та соціальної підтримки"
            : values.purpose === "study"
              ? "закладу освіти"
              : noTrailingDot(values.purposeDetails, "за місцем вимоги");
      const delivery =
        values.deliveryMethod === "post"
          ? "надіслати поштою"
          : values.deliveryMethod === "email"
            ? "надіслати електронною поштою"
            : "видати особисто";
      return {
        blocks: [
          applicationHeader(values.company, values.managerName, values.applicantName),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Прошу видати мені характеристику з місця роботи на посаді ${noTrailingDot(valueOr(values.applicantPosition))} для подання до ${purpose}. Характеристику прошу ${delivery}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-vydachu-dovidky-pro-dokhody": {
      const purpose =
        values.purpose === "bank"
          ? "банку"
          : values.purpose === "social"
            ? "органу соціального захисту населення"
            : values.purpose === "subsidy"
              ? "для оформлення субсидії"
              : "за місцем вимоги";
      const copiesValue = Number(clean(values.copies));
      const copies = Number.isInteger(copiesValue) && copiesValue > 0 ? copiesValue : 1;
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Прошу видати довідку про доходи за період ${noTrailingDot(valueOr(values.period))} для подання до ${purpose} у кількості ${copies} ${pluralUk(copies, "примірник", "примірники", "примірників")}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-vydachu-kopiyi-trudovoyi-knyzhky": {
      const what =
        values.whatToIssue === "order"
          ? "засвідчену копію наказу про звільнення"
          : values.whatToIssue === "both"
            ? "засвідчену копію трудової книжки та засвідчену копію наказу про звільнення"
            : "засвідчену копію трудової книжки";
      const dismissal = values.dismissalDate
        ? ` у зв'язку зі звільненням ${formatUADateProse(values.dismissalDate)}`
        : "";
      return {
        blocks: [
          applicationHeader(values.company, values.managerName, values.applicantName),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Відповідно до статті 47 Кодексу законів про працю України та Інструкції про порядок ведення трудових книжок, затвердженої наказом Міністерства праці України від 29.07.1993 № 58, прошу видати мені${dismissal} ${what}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-nepovnyi-robochyi-chas": {
      const hours = clean(values.hoursPerDay);
      const days = clean(values.daysPerWeek);
      const schedule = `${
        hours ? `${hours} ${pluralUk(Number(hours), "година", "години", "годин")}` : "____ годин"
      } на день і ${
        days ? `${days} ${pluralUk(Number(days), "робочий день", "робочі дні", "робочих днів")}` : "____ днів"
      } на тиждень`;
      const reason = clean(values.reason);
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Відповідно до ст. 56 Кодексу законів про працю України прошу встановити мені неповний робочий час: ${schedule}, з ${formatUADateProse(values.startDate ?? "")}.${reason ? ` Підстава: ${noTrailingDot(reason)}.` : ""}`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-dystantsiynu-robotu": {
      return {
        blocks: [
          applicationHeader(
            values.company,
            values.managerName,
            values.applicantName,
            values.applicantPosition,
          ),
          { kind: "title", text: "ЗАЯВА" },
          {
            kind: "paragraph",
            text: `Відповідно до ст. 60-2 Кодексу законів про працю України прошу перевести мене на дистанційну роботу з ${formatUADateProse(values.startDate ?? "")}. Місце виконання роботи: ${noTrailingDot(valueOr(values.workplace))}. Засоби зв'язку для координації роботи: ${noTrailingDot(valueOr(values.communication))}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    case "zayava-pro-vidklykannya-zhody-na-obrobku-danyh": {
      const ownerAddress = clean(values.ownerAddress);
      const action =
        values.action === "delete"
          ? "припинити обробку та знищити ці персональні дані"
          : values.action === "both"
            ? "припинити обробку цих даних, знищити їх та повідомити мене про виконання"
            : "припинити обробку цих персональних даних";
      return {
        blocks: [
          { kind: "title", text: "ЗАЯВА про відкликання згоди на обробку персональних даних" },
          {
            kind: "paragraph",
            text: `Я, ${valueOr(values.subjectName)}, відкликаю свою згоду на обробку персональних даних, надану ${formatUADateProse(values.consentDate ?? "")} володільцю персональних даних: ${valueOr(values.owner)}${ownerAddress ? ` (адреса: ${noTrailingDot(ownerAddress)})` : ""}. Перелік даних, згоду на обробку яких відкликано: ${noTrailingDot(values.dataList)}. Відповідно до ст. 8 Закону України «Про захист персональних даних» вимагаю ${action}.`,
          },
          {
            kind: "signatures",
            items: [{ text: `${values.date ? formatUADate(values.date) : signatureDate()} ____________`, hint: "(підпис)" }],
          },
        ],
      };
    }

    default:
      return { blocks: [] };
  }
}
/** Порожній бланк: ті самі рядки шаблону, але без жодного введеного значення. */
export function buildBlankDocumentModel(doc: DocumentDefinition): DocumentModel {
  const values: Record<string, string> = {};
  for (const field of doc.fields) values[field.name] = "";
  const model = buildDocumentModel(doc, values);
  const blankDate = /^\d{1,2}\s+\S+\s+\d{4}\s+р\./;
  return {
    blocks: model.blocks.map((block) =>
      block.kind === "signatures"
        ? {
            ...block,
            items: block.items.map((item) => ({
              ...item,
              text: blankDate.test(item.text)
                ? item.text.replace(blankDate, "____ ________ 20__ р.")
                : item.text,
            })),
          }
        : block,
    ),
  };
}

/** Текст документа для кнопки «Копіювати» — той самий порядок, що в прев'ю. */
export function documentToText(model: DocumentModel): string {
  const lines: string[] = [];
  for (const block of model.blocks) {
    if (block.kind === "title") lines.push(block.text);
    if (block.kind === "meta") lines.push(block.text);
    if (block.kind === "header") lines.push(...block.lines);
    if (block.kind === "paragraph") lines.push(block.text);
    if (block.kind === "signatures") {
      if (block.lead) lines.push(block.lead);
      for (const item of block.items) lines.push(item.hint ? `${item.text} ${item.hint}` : item.text);
    }
    if (lines.length > 0) lines.push("");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
