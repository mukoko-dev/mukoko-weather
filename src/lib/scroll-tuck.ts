"use client";

import { useEffect, useState } from "react";

/** Movement smaller than this is a finger resting, not a direction. */
export const TUCK_STEP_PX = 8;
/** This close to the top the page is at rest there: nothing is tucked away. */
export const TUCK_TOP_PX = 8;

export interface TuckState {
  /** The scroll position the next one is compared with. */
  y: number;
  tucked: boolean;
}

/**
 * Whether a floating control is out of the way after a scroll to `y`: tucked
 * while the page moves down (the visitor is reading), back as soon as it moves
 * up, and always back near the top. iOS overscrolls past the top (`y` under
 * zero), which counts as the top.
 */
export function nextTuck(state: TuckState, y: number): TuckState {
  if (y <= TUCK_TOP_PX) return { y, tucked: false };
  const moved = y - state.y;
  if (Math.abs(moved) < TUCK_STEP_PX) return state;
  return { y, tucked: moved > 0 };
}

/** `nextTuck` for the window's own scroll. False on the server. */
export function useScrollTuck(): boolean {
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let state: TuckState = { y: window.scrollY, tucked: false };
    const onScroll = () => {
      state = nextTuck(state, window.scrollY);
      setTucked(state.tucked);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return tucked;
}
