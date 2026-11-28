/** Статичний календар офіційних свят України на 2026 рік. */
export const UA_CALENDAR_YEAR = 2026;

export type HolidayName = { uk: string; en: string; pl: string };

export type Holiday = {
  date: string;
  name: HolidayName;
};

export const UA_HOLIDAYS: Holiday[] = [
  { date: "2026-01-01", name: { uk: "Новий рік", en: "New Year’s Day", pl: "Nowy Rok" } },
  { date: "2026-03-08", name: { uk: "Міжнародний жіночий день", en: "International Women’s Day", pl: "Międzynarodowy Dzień Kobiet" } },
  { date: "2026-04-12", name: { uk: "Великдень", en: "Easter", pl: "Wielkanoc" } },
  { date: "2026-05-01", name: { uk: "День праці", en: "Labour Day", pl: "Święto Pracy" } },
  { date: "2026-05-08", name: { uk: "День пам’яті та перемоги над нацизмом у Другій світовій війні 1939–1945 років", en: "Day of Remembrance and Victory over Nazism in World War II 1939–1945", pl: "Dzień Pamięci i Zwycięstwa nad Nazizmem w II wojnie światowej 1939–1945" } },
  { date: "2026-05-31", name: { uk: "Трійця", en: "Trinity Sunday", pl: "Zielone Świątki" } },
  { date: "2026-06-28", name: { uk: "День Конституції України", en: "Constitution Day of Ukraine", pl: "Dzień Konstytucji Ukrainy" } },
  { date: "2026-07-15", name: { uk: "День Української Державності", en: "Ukrainian Statehood Day", pl: "Dzień Państwowości Ukraińskiej" } },
  { date: "2026-08-24", name: { uk: "День Незалежності України", en: "Independence Day of Ukraine", pl: "Dzień Niepodległości Ukrainy" } },
  { date: "2026-10-01", name: { uk: "День захисників і захисниць України", en: "Defenders of Ukraine Day", pl: "Dzień Obrońców i Obrończyń Ukrainy" } },
  { date: "2026-12-25", name: { uk: "Різдво Христове", en: "Christmas Day", pl: "Boże Narodzenie" } },
];

const HOLIDAY_BY_DATE = new Map(UA_HOLIDAYS.map((holiday) => [holiday.date, holiday]));

export function holidayOn(dateKey: string): Holiday | undefined {
  return HOLIDAY_BY_DATE.get(dateKey);
}

export function holidaysInMonth(year: number, month: number): Holiday[] {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  return UA_HOLIDAYS.filter((holiday) => holiday.date.startsWith(prefix));
}

export function holidayName(holiday: Holiday, locale: string): string {
  return holiday.name[locale as keyof HolidayName] ?? holiday.name.uk;
}

export const UA_HOLIDAY_KEYS = new Set(UA_HOLIDAYS.map((holiday) => holiday.date));
