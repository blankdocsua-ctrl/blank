/**
 * Редакційний порядок за очікуваним попитом.
 * Це не статистика: жодних лічильників і відсотків на сайті не показуємо.
 */
export const DOCUMENT_POPULARITY = [
  "zayava-na-vidpustku",
  "zayava-pro-zvilnennya",
  "rozpyska-otrymannya-koshtiv",
  "pretenziya-tovar-nalezhnoi-yakosti",
  "zayava-vidpustka-za-vlasnyi-rakhunok",
  "poyasnyuvalna-zapyska",
  "rozpyska-povernennya-borgu",
  "akt-pryjomu-peredachi-kvartyry",
  "pretenziya-tovar-nenalezhnoi-yakosti",
  "dovirenist-na-otrymannya-korespondentsiyi",
  "zayava-pro-vydachu-kharakterystyky",
  "zayava-pro-vydachu-dovidky-pro-dokhody",
  "zayava-pro-vydachu-kopiyi-trudovoyi-knyzhky",
  "zayava-pro-nepovnyi-robochyi-chas",
  "zayava-pro-dystantsiynu-robotu",
  "zgoda-na-obrobku-personalnyh-danyh",
  "zayava-pro-vidklykannya-zhody-na-obrobku-danyh",
  "zapyt-na-publichnu-informatsiyu",
  "zayava-na-pryjom-na-robotu",
  "zayava-pro-perevedennya",
] as const;

const RANK = new Map<string, number>(DOCUMENT_POPULARITY.map((slug, index) => [slug, index]));

export function popularityRank(slug: string): number {
  return RANK.get(slug) ?? Number.MAX_SAFE_INTEGER;
}

/** Стабільне сортування: невідомі слаги йдуть у кінці, зберігаючи власний порядок. */
export function sortByPopularity<T extends { slug: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => popularityRank(a.slug) - popularityRank(b.slug));
}
