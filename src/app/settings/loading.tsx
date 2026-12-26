import { IdentitySkeleton } from "@/components/identity/IdentitySkeleton";
import { PageShellSkeleton } from "@/components/layout/PageShell";

export default function SettingsLoading() {
  return (
    <PageShellSkeleton width="wide" label="Loading settings">
      <IdentitySkeleton />
    </PageShellSkeleton>
  );
}
