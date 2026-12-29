import { IdentitySkeleton } from "@/components/identity/IdentitySkeleton";
import { PageShellSkeleton } from "@/components/layout/PageShell";

export default function ProfileLoading() {
  return (
    <PageShellSkeleton width="wide" label="Loading profile">
      <IdentitySkeleton />
    </PageShellSkeleton>
  );
}
