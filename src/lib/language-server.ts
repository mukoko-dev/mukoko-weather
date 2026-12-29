/** The reader's language in a server component. Client ones use `useTranslate`. */
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { loadMessages } from "@/messages";
import { isFeatureEnabled } from "./feature-flags";
import type { Locale } from "./i18n";
import { chooseLanguage, LANGUAGE_COOKIE, LANGUAGE_HEADER } from "./language";
import { createTranslator, english, type Translate } from "./translate";

export const getLanguage = cache(async (): Promise<Locale> => {
  // Off: read nothing, so a page that needs no request stays as it is.
  if (!isFeatureEnabled("multi_language")) return "en";
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return chooseLanguage({
    enabled: true,
    link: head.get(LANGUAGE_HEADER),
    saved: jar.get(LANGUAGE_COOKIE)?.value,
    accept: head.get("accept-language"),
  });
});

export const getTranslate = cache(async (): Promise<Translate> => {
  const language = await getLanguage();
  if (language === "en") return english;
  return createTranslator(await loadMessages(language));
});
