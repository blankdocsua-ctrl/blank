import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/*
  tailwind-merge не знає наших типографічних ключів і плутає їх із кольорами
  тексту. Додаємо їх до групи розмірів, щоб `text-caption text-ink-muted`
  зберігав і розмір, і колір.
*/
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: ["micro", "caption", "btn", "body", "lead", "h1", "h2", "display"],
        },
      ],
    },
  },
});

/** Склеює класи Tailwind без конфліктів. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
