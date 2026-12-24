/**
 * The two switches of "a signed-in person's activities and saved places follow
 * them" (mukoko-dev/mukoko-weather#484). A module of its own, two constants and
 * nothing else, so the browser can read them without loading the contract or
 * the merge: while a switch is off, none of that code is fetched.
 *
 * Activities are ON since 2026-12-24. The live `identity.persons` validator was
 * read that day: it allows fields it does not name, so it accepts `activities`
 * as it is, and no database change was applied (nyuchi/data-infra#212 adds the
 * field to the model). Saving was tried with a made-up person on two browsers
 * against a local MongoDB carrying a copy of that validator.
 *
 * With a switch off, the route answers `503 preferences_unavailable` and the
 * browser sends nothing, the same pattern as `PLATFORM_DEVICES_READY` in
 * `platform-devices.ts`. `preferences-route-shipped.test.ts` pins what ships
 * (CONTRIBUTING.md, "Turning on activities that follow the person").
 */

/** Activities, and the route as a whole. Set to `false` to stop saving. */
export const PERSON_PREFERENCES_READY = true;

/**
 * Saved places. Flip only once the owner has decided the key custody and the
 * encrypted-or-readable question (the pull request for #484 states it). They
 * are ciphertext only until then (data-infra ADR-0002).
 */
export const PERSON_SAVED_PLACES_READY = false;
