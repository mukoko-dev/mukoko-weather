"use client";

import type { ComponentProps } from "react";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/** The trail's landmark, named in the reader's language. */
export function TrailNav(props: ComponentProps<"nav">) {
  return <nav aria-label={useTranslate()("Breadcrumb")} {...props} />;
}
