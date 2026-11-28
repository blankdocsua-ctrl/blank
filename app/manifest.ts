import type { MetadataRoute } from "next";
// Статичний експорт: маршрут генерується під час збірки.
export const dynamic = "force-static";


export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Бланк — юридичні документи",
    short_name: "Бланк",
    description: "Безкоштовні юридичні документи: PDF і Word без реєстрації.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f0e6",
    theme_color: "#0b1b33",
    lang: "uk",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}