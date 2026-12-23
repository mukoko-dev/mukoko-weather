import { describe, expect, it } from "vitest";
import {
  nextTuck,
  TUCK_STEP_PX,
  TUCK_TOP_PX,
  type TuckState,
} from "./scroll-tuck";

/** The state after scrolling through `positions`, from the top. */
function after(...positions: number[]): TuckState {
  return positions.reduce(nextTuck, { y: 0, tucked: false });
}

describe("nextTuck", () => {
  it("tucks away on the way down and comes back on the way up", () => {
    expect(after(400).tucked).toBe(true);
    expect(after(400, 380).tucked).toBe(false);
    expect(after(400, 380, 420).tucked).toBe(true);
  });

  it("never tucks near the top, overscroll included", () => {
    expect(after(TUCK_TOP_PX).tucked).toBe(false);
    expect(after(400, 0).tucked).toBe(false);
    expect(after(400, -60).tucked).toBe(false);
  });

  it("ignores a jitter, and adds slow movement up instead of losing it", () => {
    const step = TUCK_STEP_PX - 1;
    expect(after(400, 400 - step).tucked).toBe(true);
    expect(after(400, 400 - step, 400 - 2 * step).tucked).toBe(false);
  });
});
