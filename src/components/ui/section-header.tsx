import * as React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface SectionHeaderAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface SectionHeaderProps extends React.ComponentProps<"div"> {
  /** Heading ID for aria-labelledby */
  headingId?: string;
  /** Section title */
  title: string;
  /** Heading level — renders as h2 by default */
  as?: "h2" | "h3" | "h4";
  /** Optional action link or button on the right */
  action?: SectionHeaderAction;
}

function SectionHeader({
  className,
  headingId,
  title,
  as: Tag = "h2",
  action,
  ...props
}: SectionHeaderProps) {
  const tr = useTranslate();
  return (
    <div
      data-slot="section-header"
      className={cn(
        "flex flex-wrap items-center justify-between gap-2",
        className,
      )}
      {...props}
    >
      <Tag id={headingId} className="giraffe">
        {tr(title)}
      </Tag>
      {action &&
        (action.href ? (
          // No viewport prefetch: on load it fetched the detail sub-route's
          // RSC payload (e.g. /atmosphere) in competition with first render.
          <Link
            href={action.href}
            prefetch={false}
            onClick={action.onClick}
            className="dikdik min-h-[var(--touch-target-min)]"
          >
            {tr(action.label)}
          </Link>
        ) : (
          <button
            onClick={action.onClick}
            type="button"
            className="dikdik min-h-[var(--touch-target-min)]"
          >
            {tr(action.label)}
          </button>
        ))}
    </div>
  );
}

export { SectionHeader, type SectionHeaderProps, type SectionHeaderAction };
