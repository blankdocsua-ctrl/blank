import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

const loadMessages = {
  uk: () => import("../messages/uk.json"),
  en: () => import("../messages/en.json"),
  pl: () => import("../messages/pl.json"),
} as const;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    timeZone: "Europe/Kyiv",
    messages: (await loadMessages[locale]()).default,
  };
});