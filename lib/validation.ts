import { isFieldVisible, todayIso, type DocumentDefinition } from "@/lib/documents";
import { daysBetweenIso, inclusiveDays, isValidIsoDate } from "@/lib/date";
import { parseAmount } from "@/lib/words";

export type ValidationErrors = Record<string, string>;
export type ValidationResult = {
  valid: boolean;
  errors: ValidationErrors;
  warnings: ValidationErrors;
  missingRequired: number;
  requiredTotal: number;
  requiredFilled: number;
  errorCount: number;
  warningCount: number;
};

const MAX_AMOUNT = 999_999_999_999.99;

/** Валідація всіх полів документа. Коди помилок перекладаються у формі. */
export function validateDocument(
  doc: DocumentDefinition,
  values: Record<string, string>,
): ValidationResult {
  const errors: ValidationErrors = {};
  const warnings: ValidationErrors = {};
  let missingRequired = 0;
  let requiredTotal = 0;
  let requiredFilled = 0;

  for (const field of doc.fields) {
    if (!isFieldVisible(field, values)) continue;
    const raw = values[field.name] ?? "";
    const value = raw.trim();

    if (field.required) {
      requiredTotal += 1;
      if (value) requiredFilled += 1;
    }

    if (!value) {
      if (field.required) {
        errors[field.name] = "required";
        missingRequired += 1;
      }
      continue;
    }

    if (field.type === "date" && !isValidIsoDate(value)) {
      errors[field.name] = "invalidDate";
      continue;
    }

    if (field.type === "date" && field.maxDate === "today" && value > todayIso()) {
      errors[field.name] = "futureDate";
      continue;
    }

    // Відносне обмеження: початок не пізніше кінця, отримання не раніше купівлі.
    if (field.type === "date" && field.notAfter) {
      const later = field.notAfter.find((name) => {
        const other = values[name] ?? "";
        return isValidIsoDate(other) && isValidIsoDate(value) && value > other;
      });
      if (later) {
        errors[field.name] = "dateTooLate";
        continue;
      }
    }

    if (field.type === "date" && field.notBefore) {
      const earlier = field.notBefore.find((name) => {
        const other = values[name] ?? "";
        return isValidIsoDate(other) && isValidIsoDate(value) && value < other;
      });
      if (earlier) {
        errors[field.name] = "dateTooEarly";
        continue;
      }
    }

    if (field.type === "money") {
      const amount = parseAmount(value);
      if (amount === null) errors[field.name] = "amountInvalid";
      else if (amount <= 0) errors[field.name] = "amountPositive";
      else if (amount > MAX_AMOUNT) errors[field.name] = "amountTooLarge";
      continue;
    }

    if (field.type === "number") {
      const numeric = Number(value);
      if (!Number.isFinite(numeric) || numeric <= 0 || !Number.isInteger(numeric)) {
        errors[field.name] = "positiveInteger";
      }
    }
  }

  if (doc.dateRange) {
    const [startKey, endKey] = doc.dateRange;
    const start = values[startKey] ?? "";
    const end = values[endKey] ?? "";
    if (!errors[startKey] && !errors[endKey] && isValidIsoDate(start) && isValidIsoDate(end) && end < start) {
      errors[endKey] = "dateOrder";
    }

    // Відпустка не може тривати більше календарних днів, ніж проміжок між датами:
    // святкові дні зменшують кількість, але не збільшують її.
    if (!errors.days && values.days && isValidIsoDate(start) && isValidIsoDate(end) && end >= start) {
      const span = inclusiveDays(start, end);
      const numeric = Number(values.days);
      if (span !== null && Number.isInteger(numeric) && numeric > span) errors.days = "daysTooLarge";
    }
  }

  // 14 днів — лише попередження: продавець може встановити довший строк.
  if (doc.slug === "pretenziya-tovar-nalezhnoi-yakosti") {
    const online = values.purchasedOnline === "yes";
    const referenceName = online ? "receivedDate" : "purchaseDate";
    const reference = values[referenceName] ?? "";
    const purchaseDate = values.purchaseDate ?? "";
    const receivedDate = values.receivedDate ?? "";

    if (
      online &&
      !errors.receivedDate &&
      !errors.purchaseDate &&
      isValidIsoDate(purchaseDate) &&
      isValidIsoDate(receivedDate) &&
      receivedDate < purchaseDate
    ) {
      errors.receivedDate = "dateOrder";
    }

    if (!errors[referenceName] && isValidIsoDate(reference)) {
      const elapsed = daysBetweenIso(reference, todayIso());
      if (elapsed !== null && elapsed > 14) warnings[referenceName] = "qualityWindowWarning";
    }
  }

  const errorCount = Object.keys(errors).length;
  return {
    valid: errorCount === 0,
    errors,
    warnings,
    missingRequired,
    requiredTotal,
    requiredFilled,
    errorCount,
    warningCount: Object.keys(warnings).length,
  };
}
