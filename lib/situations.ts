/**
 * Людські сценарії для блоку «Яка у вас ситуація?».
 * Покривають усі 20 документів і 8 карток інструментів.
 * Порядок редакційний: найчастіші життєві ситуації — вище.
 */
export type Situation = {
  key: string;
  href: string;
};

export const SITUATIONS: Situation[] = [
  { key: "vacationDenied", href: "/documents/zayava-na-vidpustku" },
  { key: "quitJob", href: "/documents/zayava-pro-zvilnennya" },
  { key: "lentMoney", href: "/documents/rozpyska-otrymannya-koshtiv" },
  { key: "storeRefuses", href: "/documents/pretenziya-tovar-nalezhnoi-yakosti" },
  { key: "unpaidLeave", href: "/documents/zayava-vidpustka-za-vlasnyi-rakhunok" },
  { key: "explainLate", href: "/documents/poyasnyuvalna-zapyska" },
  { key: "repayDebt", href: "/documents/rozpyska-povernennya-borgu" },
  { key: "rentApartment", href: "/documents/akt-pryjomu-peredachi-kvartyry" },
  { key: "brokenGoods", href: "/documents/pretenziya-tovar-nenalezhnoi-yakosti" },
  { key: "collectParcel", href: "/documents/dovirenist-na-otrymannya-korespondentsiyi" },
  { key: "workReference", href: "/documents/zayava-pro-vydachu-kharakterystyky" },
  { key: "incomeProof", href: "/documents/zayava-pro-vydachu-dovidky-pro-dokhody" },
  { key: "employmentCopy", href: "/documents/zayava-pro-vydachu-kopiyi-trudovoyi-knyzhky" },
  { key: "partTime", href: "/documents/zayava-pro-nepovnyi-robochyi-chas" },
  { key: "remoteWork", href: "/documents/zayava-pro-dystantsiynu-robotu" },
  { key: "dataConsent", href: "/documents/zgoda-na-obrobku-personalnyh-danyh" },
  { key: "revokeConsent", href: "/documents/zayava-pro-vidklykannya-zhody-na-obrobku-danyh" },
  { key: "publicInfo", href: "/documents/zapyt-na-publichnu-informatsiyu" },
  { key: "newJob", href: "/documents/zayava-na-pryjom-na-robotu" },
  { key: "transferJob", href: "/documents/zayava-pro-perevedennya" },
  { key: "countDays", href: "/tools/days-between" },
  { key: "checkCalendar", href: "/tools/ua-calendar" },
  { key: "makeQr", href: "/tools/qr-code" },
  { key: "makePassword", href: "/tools/password" },
  { key: "checkIban", href: "/tools/iban-check" },
  { key: "checkCard", href: "/tools/card-check" },
  { key: "makeResume", href: "/tools/resume" },
  { key: "makeInvoice", href: "/tools/invoice" },
];
