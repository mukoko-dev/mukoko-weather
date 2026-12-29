/**
 * Tests for the /profile data layer — identity.persons is the source of truth
 * (Mukoko ecosystem standard), with per-field session fallbacks, fail-soft
 * reads, own-record-only writes, and capability-filtered organisations.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

const personsFindOne = vi.fn();
const personsUpdateOne = vi.fn();
const membershipsAggregate = vi.fn();

vi.mock("./db", () => ({
  personsCollection: () => ({
    findOne: personsFindOne,
    updateOne: personsUpdateOne,
  }),
  entityMembershipsCollection: () => ({
    aggregate: (pipeline: unknown) => ({
      toArray: () => membershipsAggregate(pipeline),
    }),
  }),
}));

vi.mock("./observability", () => ({
  logError: vi.fn(),
  logWarn: vi.fn(),
}));

import {
  getMyOrganizations,
  getMyPicture,
  getMyProfile,
  updateMyName,
} from "./profile";

const user = {
  id: "user_01",
  email: "bryan@nyuchi.com",
  firstName: "Session",
  lastName: "Claim",
  profilePictureUrl: "https://workos.example/pic.png",
};

beforeEach(() => {
  personsFindOne.mockReset();
  personsUpdateOne.mockReset();
  membershipsAggregate.mockReset();
});

describe("getMyProfile", () => {
  it("reads the caller's own active record by workosUserId", async () => {
    personsFindOne.mockResolvedValue(null);
    await getMyProfile(user);
    expect(personsFindOne.mock.calls[0][0]).toEqual({
      workosUserId: "user_01",
    });
  });

  it("is the profile of the account a joined one was joined to", async () => {
    personsFindOne
      .mockResolvedValueOnce({
        _id: "p2",
        isActive: false,
        givenName: "Old",
        mergedIntoPersonId: "p1",
      })
      .mockResolvedValueOnce({ _id: "p1", givenName: "Mai" });
    const p = await getMyProfile(user);
    expect([p.personId, p.givenName]).toEqual(["p1", "Mai"]);
  });

  it("is the session's own claims for a closed account", async () => {
    personsFindOne.mockResolvedValue({ _id: "p1", isActive: false });
    expect((await getMyProfile(user)).personId).toBeNull();
  });

  it("prefers identity.persons fields over the session claims", async () => {
    personsFindOne.mockResolvedValue({
      _id: "person-1",
      givenName: "Bryan",
      familyName: "Fawcett",
      picture: "https://profile-images.mukoko.com/p.jpg",
      interests: ["farming", 3],
    });
    const p = await getMyProfile(user);
    expect(p.personId).toBe("person-1");
    expect(p.givenName).toBe("Bryan");
    expect(p.familyName).toBe("Fawcett");
    expect(p.picture).toBe("https://profile-images.mukoko.com/p.jpg");
    expect(p.interests).toEqual(["farming"]);
  });

  it("falls back per-field to the session claims", async () => {
    personsFindOne.mockResolvedValue({ _id: "person-1", givenName: "Bryan" });
    const p = await getMyProfile(user);
    expect(p.givenName).toBe("Bryan");
    expect(p.familyName).toBe("Claim");
    expect(p.picture).toBe("https://workos.example/pic.png");
  });

  it.each([
    ["changed in another app", "Mai Moyo", "Mai", "Moyo"],
    ["with a longer family name", "Mai van der Berg", "Mai", "van der Berg"],
    ["changed to a single name", "Mai", "Mai", null],
    ["unchanged", "Bryan Fawcett", "Bryan", "Fawcett"],
  ])("shows the whole name when it was %s", async (_what, name, given, fam) => {
    personsFindOne.mockResolvedValue({
      _id: "person-1",
      name,
      givenName: "Bryan",
      familyName: "Fawcett",
    });
    const p = await getMyProfile(user);
    expect([p.givenName, p.familyName]).toEqual([given, fam]);
  });

  it("keeps a two-word given name together", async () => {
    personsFindOne.mockResolvedValue({
      _id: "person-1",
      name: "Mary Anne Moyo",
      givenName: "Mary Anne",
      familyName: "Moyo",
    });
    const p = await getMyProfile(user);
    expect([p.givenName, p.familyName]).toEqual(["Mary Anne", "Moyo"]);
  });

  it("is fail-soft: a DB error yields the session-claim profile", async () => {
    personsFindOne.mockRejectedValue(new Error("down"));
    const p = await getMyProfile(user);
    expect(p.personId).toBeNull();
    expect(p.givenName).toBe("Session");
  });
});

describe("getMyPicture", () => {
  const PHOTO = "https://profile-images.mukoko.com/person/p1/avatar-1.jpg";

  it("is the photo on the caller's own record", async () => {
    personsFindOne.mockResolvedValue({ _id: "p1", picture: PHOTO });
    expect(await getMyPicture("user_01")).toBe(PHOTO);
    expect(personsFindOne.mock.calls[0][0]).toEqual({
      workosUserId: "user_01",
    });
  });

  it("follows a joined account to the one it was joined to", async () => {
    personsFindOne
      .mockResolvedValueOnce({
        _id: "p2",
        isActive: false,
        picture: null,
        mergedIntoPersonId: "p1",
      })
      .mockResolvedValueOnce({ _id: "p1", isActive: true, picture: PHOTO });
    expect(await getMyPicture("user_02")).toBe(PHOTO);
    expect(personsFindOne.mock.calls[1][0]).toEqual({ _id: "p1" });
  });

  it.each([
    ["no record", null],
    ["no photo", { _id: "p1", picture: null }],
    ["a closed account", { _id: "p1", isActive: false, picture: PHOTO }],
    ["accounts joined in a loop", { _id: "p1", mergedIntoPersonId: "p1" }],
  ])("is null for %s", async (_what, doc) => {
    personsFindOne.mockResolvedValue(doc);
    expect(await getMyPicture("user_01")).toBeNull();
  });

  it("rejects when the record could not be read", async () => {
    personsFindOne.mockRejectedValue(new Error("down"));
    await expect(getMyPicture("user_01")).rejects.toThrow("down");
  });
});

describe("getMyOrganizations", () => {
  it("returns [] without a personId and never queries", async () => {
    expect(await getMyOrganizations(null)).toEqual([]);
    expect(membershipsAggregate).not.toHaveBeenCalled();
  });

  it("scopes to the person's active memberships and drops capability-less roles", async () => {
    membershipsAggregate.mockResolvedValue([
      { entityId: "e1", role: "founder", entityName: "Nyuchi", title: null },
      { entityId: "e2", role: "stranger", entityName: "Other" },
    ]);
    const orgs = await getMyOrganizations("person-1");
    const match = membershipsAggregate.mock.calls[0][0][0].$match;
    expect(match.personId).toBe("person-1");
    expect(match.isActive).toBe(true);
    expect(orgs).toHaveLength(1);
    expect(orgs[0]).toMatchObject({
      entityId: "e1",
      entityName: "Nyuchi",
      capabilities: ["entity:read", "entity:manage", "entity:members"],
    });
  });

  it("is fail-soft: a DB error yields []", async () => {
    membershipsAggregate.mockRejectedValue(new Error("down"));
    expect(await getMyOrganizations("person-1")).toEqual([]);
  });
});

describe("updateMyName", () => {
  beforeEach(() => personsFindOne.mockResolvedValue({ _id: "p1" }));

  it("changes the account a joined one was joined to", async () => {
    personsFindOne
      .mockReset()
      .mockResolvedValueOnce({ _id: "p2", mergedIntoPersonId: "p1" })
      .mockResolvedValueOnce({ _id: "p1" });
    personsUpdateOne.mockResolvedValue({ matchedCount: 1 });
    expect(await updateMyName("user_02", "Mai", "Moyo")).toBe(true);
    expect(personsUpdateOne.mock.calls[0][0]).toEqual({
      _id: "p1",
      isActive: { $ne: false },
    });
  });

  it("writes nothing for a person with no active record", async () => {
    personsFindOne.mockResolvedValue({ _id: "p1", isActive: false });
    expect(await updateMyName("user_01", "Mai", "Moyo")).toBe(false);
    expect(personsUpdateOne).not.toHaveBeenCalled();
  });

  it("updates only the caller's record, allowlisted fields, no upsert", async () => {
    personsUpdateOne.mockResolvedValue({ matchedCount: 1 });
    expect(await updateMyName("user_01", "Bryan", "Fawcett")).toBe(true);
    const [filter, update, options] = personsUpdateOne.mock.calls[0];
    expect(filter).toEqual({
      workosUserId: "user_01",
      isActive: { $ne: false },
    });
    expect(Object.keys(update.$set).sort()).toEqual(
      [
        "familyName",
        "givenName",
        "name",
        "profileUpdatedAt",
        "updatedAt",
      ].sort(),
    );
    expect(update.$set.profileUpdatedAt).toEqual(update.$set.updatedAt);
    expect(update.$set.name).toBe("Bryan Fawcett");
    expect(options).toBeUndefined();
  });

  it("returns false when no record matched or the write throws", async () => {
    personsUpdateOne.mockResolvedValue({ matchedCount: 0 });
    expect(await updateMyName("user_01", "A", "")).toBe(false);
    personsUpdateOne.mockRejectedValue(new Error("down"));
    expect(await updateMyName("user_01", "A", "")).toBe(false);
  });
});
