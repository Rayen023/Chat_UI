import avatarUser from "./assets/icons/avataruser.png";
import capitalHumainIcon from "./assets/icons/capitalhumain.png";
import chatAcadienIcon from "./assets/icons/chatacadien.png";
import patrimoineIcon from "./assets/icons/patrimoine.png";
import type { Language } from "./components/LanguageToggle";
import type { RelatedAppItem } from "./components/RelatedAppsPanel";

export type AppId = "chatacadien" | "capitalhumain" | "patrimoine";

export const APP_ICONS = {
  chatacadien: chatAcadienIcon,
  capitalhumain: capitalHumainIcon,
  patrimoine: patrimoineIcon,
  user: avatarUser,
} as const;

export interface AcadianAppEntry {
  id: AppId;
  title: string;
  href: string;
  iconSrc: string;
  description: Record<Language, string>;
}

export const ACADIAN_APPS: readonly AcadianAppEntry[] = [
  {
    id: "chatacadien",
    title: "ChatAcadien",
    href: "https://chatacadien.ca/",
    iconSrc: chatAcadienIcon,
    description: {
      fr: "Registres généalogiques (1700–1900) et CEAAC",
      en: "Genealogical records (1700–1900) & CEAAC",
    },
  },
  {
    id: "patrimoine",
    title: "ChatPatrimoine",
    href: "https://images.chatacadien.ca/",
    iconSrc: patrimoineIcon,
    description: {
      fr: "Explorer des photographies historiques acadiennes",
      en: "Explore historical Acadian photographs",
    },
  },
  {
    id: "capitalhumain",
    title: "ChatCapitalHumain",
    href: "https://capital.chatacadien.ca/",
    iconSrc: capitalHumainIcon,
    description: {
      fr: "Analyser des enquêtes étudiantes acadiennes",
      en: "Analyze Acadian student surveys",
    },
  },
];

export function getRelatedApps(
  currentApp: AppId,
  language: Language,
): RelatedAppItem[] {
  return ACADIAN_APPS.filter((app) => app.id !== currentApp).map((app) => ({
    title: app.title,
    description: app.description[language],
    href: app.href,
    iconSrc: app.iconSrc,
  }));
}
