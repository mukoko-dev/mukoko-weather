import { Skeleton } from "@/components/ui/skeleton";

/** Profile and Settings while they load: the card, the tab bar, two sections. */
export function IdentitySkeleton() {
  return (
    <div className="flex flex-col gap-3.5">
      <Skeleton className="h-60 w-full rounded-[var(--radius-card)]" />
      <Skeleton className="h-12 w-full rounded-[var(--radius-card)]" />
      <Skeleton className="h-40 w-full rounded-[var(--radius-card)]" />
      <Skeleton className="h-40 w-full rounded-[var(--radius-card)]" />
    </div>
  );
}
