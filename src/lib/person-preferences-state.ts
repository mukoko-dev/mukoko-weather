/**
 * What the rest of the app may know about the person-preferences sync
 * (mukoko-dev/mukoko-weather#484): whether it is running, which of the
 * device's activities it could not take onto the profile, and a way to ask for
 * a pass now. Kept in module memory, in a module of their own so the legacy device-profile
 * replication (`rxdb/replication.ts`) can read the first without loading the sync.
 */

let active = false;
let overflow: readonly string[] = [];

/**
 * True while the sync is running for a signed-in person. The legacy
 * `/v1/devices` pull then leaves the device's activities alone, so two syncs
 * of one list do not overwrite each other (`replication.ts`).
 */
export function isPersonSyncActive(): boolean {
  return active;
}

export function setPersonSyncActive(value: boolean): void {
  active = value;
  if (!value) overflow = [];
}

/** One pass of the running sync: true when the account was read and merged. */
type Pass = () => Promise<boolean>;

/** How long a page waits for the sync to start before it says it failed. */
export const SYNC_START_WAIT_MS = 15_000;

let pass: Pass | null = null;
const waiting = new Set<(run: Pass) => void>();

/** Set by the sync while it runs, null when it stops. */
export function setPersonSyncPass(run: Pass | null): void {
  pass = run;
  if (!run) return;
  for (const start of waiting) start(run);
  waiting.clear();
}

/**
 * Brings the account's activities to this device now, and says whether that
 * worked. The sync starts after first paint, so this waits for it.
 */
export function syncPersonNow(): Promise<boolean> {
  if (pass) return pass();
  return new Promise((resolve) => {
    const start = (run: Pass) => {
      clearTimeout(timer);
      resolve(run());
    };
    const timer = setTimeout(() => {
      waiting.delete(start);
      resolve(false);
    }, SYNC_START_WAIT_MS);
    waiting.add(start);
  });
}

/**
 * The device's activities beyond the profile's cap: kept on this device, not
 * on the profile, so they do not follow the person. Empty when all fit. A UI
 * that says so, or stops the selection at the cap, can read this; none does
 * yet (a follow-up).
 */
export function getPersonSyncOverflow(): readonly string[] {
  return overflow;
}

export function setPersonSyncOverflow(ids: readonly string[]): void {
  overflow = [...ids];
}
