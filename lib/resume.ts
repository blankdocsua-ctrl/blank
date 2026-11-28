export type ResumeTemplate = "classic" | "modern" | "compact";
export type ResumeFont = "serif" | "sans";
export type ResumeLanguage = "uk" | "en" | "pl";
export type ResumeSectionKey =
  | "contacts"
  | "profile"
  | "experience"
  | "education"
  | "skills"
  | "languages"
  | "certificates"
  | "projects";

export type ResumeContact = {
  fullName: string;
  headline: string;
  city: string;
  phone: string;
  email: string;
  website: string;
};

export type ResumeExperience = {
  id: string;
  company: string;
  role: string;
  start: string;
  end: string;
  current: boolean;
  description: string;
  achievements: string;
};

export type ResumeEducation = {
  id: string;
  institution: string;
  degree: string;
  start: string;
  end: string;
};

export type ResumeSkill = { id: string; name: string; level: string };
export type ResumeLanguageItem = { id: string; name: string; level: string };
export type ResumeCertificate = { id: string; name: string; issuer: string; year: string };
export type ResumeProject = { id: string; name: string; role: string; description: string };

export type ResumeData = {
  template: ResumeTemplate;
  accent: string;
  font: ResumeFont;
  fontSize: number;
  lineHeight: number;
  density: "compact" | "normal" | "airy";
  margin: number;
  photo: boolean;
  photoData: string;
  language: ResumeLanguage;
  visible: Record<ResumeSectionKey, boolean>;
  order: ResumeSectionKey[];
  contact: ResumeContact;
  profile: string;
  experience: ResumeExperience[];
  education: ResumeEducation[];
  skills: ResumeSkill[];
  languages: ResumeLanguageItem[];
  certificates: ResumeCertificate[];
  projects: ResumeProject[];
};

export type CoverLetterData = {
  company: string;
  position: string;
  recipient: string;
  body: string;
  date: string;
};

export type ResumeLabels = {
  resume: string;
  contacts: string;
  profile: string;
  experience: string;
  education: string;
  skills: string;
  languages: string;
  certificates: string;
  projects: string;
  current: string;
  phone: string;
  email: string;
  city: string;
  website: string;
  letter: string;
  letterTitle: string;
  letterDate: string;
  letterTo: string;
  letterCompany: string;
  letterPosition: string;
  letterRecipient: string;
  letterBody: string;
  letterGenerate: string;
  letterHint: string;
  present: string;
  page: string;
};

export const RESUME_LABELS: Record<ResumeLanguage, ResumeLabels> = {
  uk: {
    resume: "РЕЗЮМЕ",
    contacts: "Контакти",
    profile: "Профіль",
    experience: "Досвід роботи",
    education: "Освіта",
    skills: "Навички",
    languages: "Мови",
    certificates: "Сертифікати",
    projects: "Проєкти",
    current: "дотепер",
    phone: "Телефон",
    email: "Email",
    city: "Місто",
    website: "Портфоліо",
    letter: "Супровідний лист",
    letterTitle: "СУПРОВІДНИЙ ЛИСТ",
    letterDate: "Дата",
    letterTo: "Кому",
    letterCompany: "Компанія",
    letterPosition: "Посада",
    letterRecipient: "Контактна особа",
    letterBody: "Текст листа",
    letterGenerate: "Згенерувати з резюме",
    letterHint: "Лист створюється з даних резюме, але кожне поле можна відредагувати.",
    present: "дотепер",
    page: "Сторінка",
  },
  en: {
    resume: "RESUME",
    contacts: "Contact",
    profile: "Profile",
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    certificates: "Certificates",
    projects: "Projects",
    current: "Present",
    phone: "Phone",
    email: "Email",
    city: "Location",
    website: "Portfolio",
    letter: "Cover letter",
    letterTitle: "COVER LETTER",
    letterDate: "Date",
    letterTo: "To",
    letterCompany: "Company",
    letterPosition: "Position",
    letterRecipient: "Contact person",
    letterBody: "Letter text",
    letterGenerate: "Generate from resume",
    letterHint: "The letter is generated from your resume, but every field stays editable.",
    present: "Present",
    page: "Page",
  },
  pl: {
    resume: "CV",
    contacts: "Kontakt",
    profile: "Profil",
    experience: "Doświadczenie",
    education: "Edukacja",
    skills: "Umiejętności",
    languages: "Języki",
    certificates: "Certyfikaty",
    projects: "Projekty",
    current: "obecnie",
    phone: "Telefon",
    email: "Email",
    city: "Miasto",
    website: "Portfolio",
    letter: "List motywacyjny",
    letterTitle: "LIST MOTYWACYJNY",
    letterDate: "Data",
    letterTo: "Do",
    letterCompany: "Firma",
    letterPosition: "Stanowisko",
    letterRecipient: "Osoba kontaktowa",
    letterBody: "Treść listu",
    letterGenerate: "Wygeneruj z CV",
    letterHint: "List powstaje na podstawie CV, ale każde pole można edytować.",
    present: "obecnie",
    page: "Strona",
  },
};

export const RESUME_SECTIONS: ResumeSectionKey[] = [
  "contacts",
  "profile",
  "experience",
  "education",
  "skills",
  "languages",
  "certificates",
  "projects",
];

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const UK_EXAMPLE: ResumeData = {
  template: "classic",
  accent: "#0f766e",
  font: "serif",
  fontSize: 10.5,
  lineHeight: 1.35,
  density: "normal",
  margin: 16,
  photo: false,
  photoData: "",
  language: "uk",
  visible: {
    contacts: true,
    profile: true,
    experience: true,
    education: true,
    skills: true,
    languages: true,
    certificates: true,
    projects: true,
  },
  order: [...RESUME_SECTIONS],
  contact: {
    fullName: "Олена Ковальчук",
    headline: "HR-менеджер · підбір та адаптація персоналу",
    city: "Київ",
    phone: "+380 67 214 58 90",
    email: "olena.kovalchuk@example.com",
    website: "linkedin.com/in/olena-kovalchuk",
  },
  profile:
    "HR-менеджер із 6 роками досвіду в IT та ритейлі. Веду повний цикл підбору, вибудовую адаптацію й навчання, працюю з метриками найму. Закривала 12–18 вакансій на рік і скоротила плинність нових співробітників у перші три місяці на 23%.",
  experience: [
    {
      id: "exp-1",
      company: "Лінія Росту, Київ",
      role: "HR-менеджер",
      start: "Березень 2022",
      end: "",
      current: true,
      description: "Підбір і адаптація для комерційного та операційного напрямів, 180 співробітників.",
      achievements:
        "Закрила 46 вакансій за рік; середній час закриття скорочено з 32 до 21 дня.\nЗапровадила 30-денну програму адаптації: плинність новачків знизилася з 27% до 14%.\nНалаштувала регулярний зворотний зв'язок із керівниками та дашборд із метрик найму.",
    },
    {
      id: "exp-2",
      company: "ТехноПростір, Київ",
      role: "Рекрутер",
      start: "Вересень 2019",
      end: "Лютий 2022",
      current: false,
      description: "Підбір фахівців у продуктову та інженерну команди.",
      achievements:
        "Вела 8–10 вакансій одночасно, переважно Middle і Senior.\nСтворила базу з 600+ кандидатів і шаблони оцінювання компетенцій.\nПроводила структуровані інтерв'ю та тренінги для 5 менеджерів із найму.",
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "Київський національний економічний університет ім. В. Гетьмана",
      degree: "Магістр, управління персоналом",
      start: "2017",
      end: "2019",
    },
    {
      id: "edu-2",
      institution: "Національний університет «Києво-Могилянська академія»",
      degree: "Бакалавр, психологія",
      start: "2013",
      end: "2017",
    },
  ],
  skills: [
    { id: "skill-1", name: "Повний цикл рекрутингу", level: "Експерт" },
    { id: "skill-2", name: "Структуровані інтерв'ю", level: "Експерт" },
    { id: "skill-3", name: "Онбординг і навчання", level: "Впевнено" },
    { id: "skill-4", name: "HR-аналітика", level: "Впевнено" },
    { id: "skill-5", name: "ATS і LinkedIn Recruiter", level: "Впевнено" },
    { id: "skill-6", name: "Комунікація та фасилітація", level: "Експерт" },
  ],
  languages: [
    { id: "lang-1", name: "Українська", level: "рідна" },
    { id: "lang-2", name: "Англійська", level: "B2 — професійна" },
    { id: "lang-3", name: "Польська", level: "A2 — базова" },
  ],
  certificates: [
    {
      id: "cert-1",
      name: "HR Analytics: практичний курс",
      issuer: "Prometheus",
      year: "2025",
    },
    {
      id: "cert-2",
      name: "Recruiting Excellence",
      issuer: "Ukrainian HR Academy",
      year: "2023",
    },
  ],
  projects: [
    {
      id: "project-1",
      name: "Онбординг 2.0",
      role: "Керівниця проєкту",
      description: "Перезапуск програми адаптації для 180 співробітників: маршрут на 30 днів, чеклісти для керівників і щотижневий зворотний зв'язок.",
    },
  ],
};

const EN_EXAMPLE: ResumeData = {
  ...UK_EXAMPLE,
  language: "en",
  contact: {
    fullName: "Olena Kovalchuk",
    headline: "HR Manager · Talent Acquisition & Onboarding",
    city: "Kyiv, Ukraine",
    phone: "+380 67 214 58 90",
    email: "olena.kovalchuk@example.com",
    website: "linkedin.com/in/olena-kovalchuk",
  },
  profile:
    "HR Manager with 6 years of experience across IT and retail. I own the full hiring cycle, build onboarding and learning programs, and use hiring metrics to improve decisions. I closed 12–18 roles per year and reduced first-90-day attrition by 23%.",
  experience: [
    {
      id: "exp-1",
      company: "Growth Line, Kyiv",
      role: "HR Manager",
      start: "March 2022",
      end: "",
      current: true,
      description: "Hiring and onboarding for commercial and operations teams, 180 employees.",
      achievements:
        "Closed 46 roles in a year and reduced average time-to-hire from 32 to 21 days.\nLaunched a 30-day onboarding program; new-hire attrition fell from 27% to 14%.\nIntroduced manager feedback loops and a hiring metrics dashboard.",
    },
    {
      id: "exp-2",
      company: "Tech Space, Kyiv",
      role: "Recruiter",
      start: "September 2019",
      end: "February 2022",
      current: false,
      description: "Hiring for product and engineering teams.",
      achievements:
        "Managed 8–10 open roles at a time, mostly Middle and Senior.\nBuilt a 600+ candidate database and competency interview templates.\nRan structured interviews and trained 5 hiring managers.",
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "Kyiv National Economic University",
      degree: "MA, Human Resource Management",
      start: "2017",
      end: "2019",
    },
    {
      id: "edu-2",
      institution: "National University of Kyiv-Mohyla Academy",
      degree: "BA, Psychology",
      start: "2013",
      end: "2017",
    },
  ],
  skills: [
    { id: "skill-1", name: "Full-cycle recruiting", level: "Expert" },
    { id: "skill-2", name: "Structured interviews", level: "Expert" },
    { id: "skill-3", name: "Onboarding & learning", level: "Advanced" },
    { id: "skill-4", name: "HR analytics", level: "Advanced" },
    { id: "skill-5", name: "ATS & LinkedIn Recruiter", level: "Advanced" },
    { id: "skill-6", name: "Communication & facilitation", level: "Expert" },
  ],
  languages: [
    { id: "lang-1", name: "Ukrainian", level: "native" },
    { id: "lang-2", name: "English", level: "B2 — professional" },
    { id: "lang-3", name: "Polish", level: "A2 — basic" },
  ],
  certificates: [
    { id: "cert-1", name: "HR Analytics: practical course", issuer: "Prometheus", year: "2025" },
    { id: "cert-2", name: "Recruiting Excellence", issuer: "Ukrainian HR Academy", year: "2023" },
  ],
  projects: [
    {
      id: "project-1",
      name: "Onboarding 2.0",
      role: "Project lead",
      description: "Rebuilt onboarding for 180 employees: a 30-day journey, manager checklists, and weekly feedback.",
    },
  ],
};

const PL_EXAMPLE: ResumeData = {
  ...UK_EXAMPLE,
  language: "pl",
  contact: {
    fullName: "Olena Kowalczuk",
    headline: "HR Manager · rekrutacja i onboarding",
    city: "Kijów, Ukraina",
    phone: "+380 67 214 58 90",
    email: "olena.kovalchuk@example.com",
    website: "linkedin.com/in/olena-kovalchuk",
  },
  profile:
    "HR Manager z 6-letnim doświadczeniem w IT i handlu. Prowadzę pełny proces rekrutacji, buduję onboarding i programy rozwojowe, pracuję z metrykami zatrudnienia. Zamykałam 12–18 stanowisk rocznie i obniżyłam rotację w pierwszych 90 dniach o 23%.",
  experience: [
    {
      id: "exp-1",
      company: "Linia Wzrostu, Kijów",
      role: "HR Manager",
      start: "marzec 2022",
      end: "",
      current: true,
      description: "Rekrutacja i onboarding dla zespołów sprzedaży i operacji, 180 osób.",
      achievements:
        "Zamknęłam 46 stanowisk w rok; średni czas rekrutacji skrócił się z 32 do 21 dni.\nWdrożyłam 30-dniowy onboarding: rotacja nowych osób spadła z 27% do 14%.\nUporządkowałam informację zwrotną z menedżerami i dashboard metryk rekrutacji.",
    },
    {
      id: "exp-2",
      company: "Tech Space, Kijów",
      role: "Rekruter",
      start: "wrzesień 2019",
      end: "luty 2022",
      current: false,
      description: "Rekrutacja do zespołów produktowych i inżynierskich.",
      achievements:
        "Prowadziłam 8–10 rekrutacji jednocześnie, głównie Mid i Senior.\nZbudowałam bazę 600+ kandydatów i szablony rozmów kompetencyjnych.\nProwadziłam ustrukturyzowane rozmowy i szkolenia dla 5 menedżerów.",
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "Kijowski Narodowy Uniwersytet Ekonomiczny",
      degree: "Magister, zarządzanie zasobami ludzkimi",
      start: "2017",
      end: "2019",
    },
    {
      id: "edu-2",
      institution: "Narodowy Uniwersytet Akademia Kijowsko-Mohylańska",
      degree: "Licencjat, psychologia",
      start: "2013",
      end: "2017",
    },
  ],
  skills: [
    { id: "skill-1", name: "Pełny cykl rekrutacji", level: "Ekspert" },
    { id: "skill-2", name: "Rozmowy kompetencyjne", level: "Ekspert" },
    { id: "skill-3", name: "Onboarding i szkolenia", level: "Zaawansowany" },
    { id: "skill-4", name: "Analityka HR", level: "Zaawansowany" },
    { id: "skill-5", name: "ATS i LinkedIn Recruiter", level: "Zaawansowany" },
    { id: "skill-6", name: "Komunikacja i facylitacja", level: "Ekspert" },
  ],
  languages: [
    { id: "lang-1", name: "Ukraiński", level: "ojczysty" },
    { id: "lang-2", name: "Angielski", level: "B2 — zawodowy" },
    { id: "lang-3", name: "Polski", level: "A2 — podstawowy" },
  ],
  certificates: [
    { id: "cert-1", name: "HR Analytics: kurs praktyczny", issuer: "Prometheus", year: "2025" },
    { id: "cert-2", name: "Recruiting Excellence", issuer: "Ukrainian HR Academy", year: "2023" },
  ],
  projects: [
    {
      id: "project-1",
      name: "Onboarding 2.0",
      role: "Liderka projektu",
      description: "Przebudowa onboardingu dla 180 osób: ścieżka 30 dni, checklisty dla menedżerów i cotygodniowa informacja zwrotna.",
    },
  ],
};

export function exampleResume(language: ResumeLanguage = "uk"): ResumeData {
  const template = language === "en" ? EN_EXAMPLE : language === "pl" ? PL_EXAMPLE : UK_EXAMPLE;
  return structuredClone(template);
}

export function normalizeResume(value: unknown, language: ResumeLanguage = "uk"): ResumeData {
  const base = exampleResume(language);
  if (!value || typeof value !== "object") return base;
  const input = value as Partial<ResumeData>;
  const visible = { ...base.visible, ...(input.visible ?? {}) };
  const order = Array.isArray(input.order)
    ? input.order.filter((item): item is ResumeSectionKey => RESUME_SECTIONS.includes(item as ResumeSectionKey))
    : base.order;
  const uniqueOrder = [...new Set(order)];
  for (const key of RESUME_SECTIONS) if (!uniqueOrder.includes(key)) uniqueOrder.push(key);
  return {
    ...base,
    ...input,
    template: input.template === "modern" || input.template === "compact" ? input.template : "classic",
    font: input.font === "sans" ? "sans" : "serif",
    language: input.language === "en" || input.language === "pl" ? input.language : "uk",
    fontSize: Math.min(13, Math.max(9, Number(input.fontSize) || base.fontSize)),
    lineHeight: Math.min(1.6, Math.max(1, Number(input.lineHeight) || base.lineHeight)),
    margin: Math.min(25, Math.max(10, Number(input.margin) || base.margin)),
    density: input.density === "compact" || input.density === "airy" ? input.density : "normal",
    accent: typeof input.accent === "string" ? input.accent : base.accent,
    visible,
    order: uniqueOrder,
    contact: { ...base.contact, ...(input.contact ?? {}) },
    profile: typeof input.profile === "string" ? input.profile : base.profile,
    experience: Array.isArray(input.experience) ? input.experience : base.experience,
    education: Array.isArray(input.education) ? input.education : base.education,
    skills: Array.isArray(input.skills) ? input.skills : base.skills,
    languages: Array.isArray(input.languages) ? input.languages : base.languages,
    certificates: Array.isArray(input.certificates) ? input.certificates : base.certificates,
    projects: Array.isArray(input.projects) ? input.projects : base.projects,
  };
}

export function emptyResume(language: ResumeLanguage = "uk"): ResumeData {
  return {
    ...exampleResume(language),
    contact: { fullName: "", headline: "", city: "", phone: "", email: "", website: "" },
    profile: "",
    experience: [],
    education: [],
    skills: [],
    languages: [],
    certificates: [],
    projects: [],
  };
}

export function defaultLetter(resume: ResumeData): CoverLetterData {
  return {
    company: "",
    position: resume.contact.headline.split("·")[0]?.trim() ?? "",
    recipient: "",
    body: "",
    date: new Date().toISOString().slice(0, 10),
  };
}

function sentence(value: string): string {
  const text = value.trim();
  if (!text) return "";
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

export function buildCoverLetterBody(
  resume: ResumeData,
  letter: Pick<CoverLetterData, "company" | "position" | "recipient">,
  language: ResumeLanguage,
): string {
  const labels = RESUME_LABELS[language];
  const name = resume.contact.fullName.trim();
  const company = letter.company.trim();
  const position = letter.position.trim() || resume.contact.headline.split("·")[0]?.trim() || labels.resume;
  const recipient = letter.recipient.trim();
  const first = resume.experience[0];
  const skillNames = resume.skills.slice(0, 3).map((item) => item.name).filter(Boolean);
  const education = resume.education[0];

  if (language === "en") {
    return [
      recipient ? `Dear ${recipient},` : "Dear Hiring Team,",
      `I am writing to apply for the ${position} role${company ? ` at ${company}` : ""}. ${sentence(resume.profile)}`,
      first
        ? `Most recently I worked as ${first.role} at ${first.company}${first.current ? " (current role)" : first.end ? ` until ${first.end}` : ""}. ${sentence(first.description)} ${first.achievements.split("\n")[0] ? sentence(first.achievements.split("\n")[0]) : ""}`
        : "",
      skillNames.length > 0 ? `My core strengths include ${skillNames.join(", ")}. I would be glad to discuss how they fit your team.` : "",
      education ? `I hold a ${education.degree} from ${education.institution}.` : "",
      `Thank you for your time and consideration.`,
      `Sincerely,\n${name || "________________"}\n${resume.contact.phone} · ${resume.contact.email}`,
    ].filter(Boolean).join("\n\n");
  }

  if (language === "pl") {
    return [
      recipient ? `Szanowna Pani / Szanowny Panie ${recipient},` : "Szanowni Państwo,",
      `Aplikuję na stanowisko ${position}${company ? ` w firmie ${company}` : ""}. ${sentence(resume.profile)}`,
      first
        ? `Ostatnio pracowałam jako ${first.role} w ${first.company}${first.current ? " (obecnie)" : first.end ? ` do ${first.end}` : ""}. ${sentence(first.description)} ${first.achievements.split("\n")[0] ? sentence(first.achievements.split("\n")[0]) : ""}`
        : "",
      skillNames.length > 0 ? `Moje główne kompetencje to ${skillNames.join(", ")}. Chętnie omówię, jak mogą wesprzeć Państwa zespół.` : "",
      education ? `Ukończyłam ${education.degree} na ${education.institution}.` : "",
      "Dziękuję za czas i rozpatrzenie aplikacji.",
      `Z poważaniem,\n${name || "________________"}\n${resume.contact.phone} · ${resume.contact.email}`,
    ].filter(Boolean).join("\n\n");
  }

  return [
    recipient ? `Шановна(ий) ${recipient},` : "Шановні представники компанії,",
    `Подаю заявку на посаду ${position}${company ? ` у компанії «${company}»` : ""}. ${sentence(resume.profile)}`,
    first
      ? `Останнє місце роботи — ${first.role} у ${first.company}${first.current ? " (поточна посада)" : first.end ? ` до ${first.end}` : ""}. ${sentence(first.description)} ${first.achievements.split("\n")[0] ? sentence(first.achievements.split("\n")[0]) : ""}`
      : "",
    skillNames.length > 0 ? `Мої ключові навички — ${skillNames.join(", ")}. Буду рада обговорити, як вони допоможуть команді.` : "",
    education ? `Маю освіту: ${education.degree}, ${education.institution}.` : "",
    "Дякую за час і розгляд моєї заявки.",
    `З повагою,\n${name || "________________"}\n${resume.contact.phone} · ${resume.contact.email}`,
  ].filter(Boolean).join("\n\n");
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function sectionVisible(resume: ResumeData, key: ResumeSectionKey): boolean {
  if (key === "contacts") return resume.visible.contacts;
  return resume.visible[key] && !(key === "profile" && !resume.profile.trim());
}

export function resumePlainText(resume: ResumeData): string {
  const labels = RESUME_LABELS[resume.language];
  const lines: string[] = [resume.contact.fullName, resume.contact.headline, [resume.contact.city, resume.contact.phone, resume.contact.email, resume.contact.website].filter(Boolean).join(" · "), ""];
  for (const key of resume.order) {
    if (!resume.visible[key]) continue;
    if (key === "contacts") continue;
    lines.push(labels[key].toUpperCase());
    if (key === "profile") lines.push(resume.profile, "");
    if (key === "experience") {
      for (const item of resume.experience) {
        lines.push(`${item.role} — ${item.company} (${item.start} — ${item.current ? labels.present : item.end})`);
        if (item.description) lines.push(item.description);
        lines.push(...item.achievements.split("\n").filter(Boolean));
        lines.push("");
      }
    }
    if (key === "education") {
      for (const item of resume.education) lines.push(`${item.degree} — ${item.institution}, ${item.start}–${item.end}`);
      lines.push("");
    }
    if (key === "skills") lines.push(resume.skills.map((item) => `${item.name}${item.level ? ` — ${item.level}` : ""}`).join(" · "), "");
    if (key === "languages") lines.push(resume.languages.map((item) => `${item.name} — ${item.level}`).join(" · "), "");
    if (key === "certificates") lines.push(resume.certificates.map((item) => `${item.name}, ${item.issuer}, ${item.year}`).join("\n"), "");
    if (key === "projects") lines.push(resume.projects.map((item) => `${item.name} — ${item.role}. ${item.description}`).join("\n"), "");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
