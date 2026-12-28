import * as React from "react";

import { cn } from "@/lib/utils";
import { Tr } from "@/components/i18n/LanguageProvider";

interface InfoRowProps extends React.ComponentProps<"div"> {
  /** Label text (left side) */
  label: string;
  /** Value content (right side) — string or ReactNode */
  value: React.ReactNode;
}

function InfoRow({ className, label, value, ...props }: InfoRowProps) {
  return (
    <div
      data-slot="info-row"
      className={cn("flex justify-between gap-2", className)}
      {...props}
    >
      <dt className="text-text-secondary">
        <Tr>{label}</Tr>
      </dt>
      <dd className="text-right font-medium text-text-primary">
        <Tr>{value}</Tr>
      </dd>
    </div>
  );
}

export { InfoRow, type InfoRowProps };
