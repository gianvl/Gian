import { useScroll, useSpring, type MotionValue } from "motion/react";
import type { RefObject } from "react";

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Progress (0 to 1) through a tall section whose content is pinned with
 * `position: sticky`. Lightly sprung, so wheel steps read as smooth motion
 * without taking over the browser's own scrolling.
 */
export function usePinnedProgress(
  ref: RefObject<HTMLElement | null>
): MotionValue<number> {
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  return useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.35 });
}
