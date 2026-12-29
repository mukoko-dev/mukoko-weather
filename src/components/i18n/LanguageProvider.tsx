"use client";

import { createContext, use, useContext, useMemo } from "react";
import type { Locale } from "@/lib/i18n";
import { createTranslator, english, type Translate } from "@/lib/translate";
import { loadMessages, messagesNow } from "@/messages";

interface LanguageContextValue {
  language: Locale;
  tr: Translate;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  tr: english,
});

/**
 * Gives the app its language. English passes straight through. For another
 * language the browser waits for the catalog before it hydrates; the page the
 * server sent, already translated, stays on the screen meanwhile.
 */
export function LanguageProvider({
  language,
  children,
}: {
  language: Locale;
  children: React.ReactNode;
}) {
  const messages = messagesNow(language) ?? use(loadMessages(language));
  const value = useMemo(
    () => ({
      language,
      tr: language === "en" ? english : createTranslator(messages),
    }),
    [language, messages],
  );
  return <LanguageContext value={value}>{children}</LanguageContext>;
}

/** `const tr = useTranslate()`, then `tr("Feels like")`. */
export function useTranslate(): Translate {
  return useContext(LanguageContext).tr;
}

export function useLanguage(): Locale {
  return useContext(LanguageContext).language;
}

/**
 * Text where a hook cannot go: a class component, or one that both the server
 * and the browser render. Anything but a string is drawn as it is.
 */
export function Tr({ children }: { children: React.ReactNode }) {
  return useTranslate()(children);
}
