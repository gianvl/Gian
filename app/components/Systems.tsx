import { motion, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { architecture } from "../lib/content";
import { usePinnedProgress } from "../lib/scroll";

interface PointProps {
  text: string;
  index: number;
  progress: MotionValue<number>;
}

/** A design decision that fades in as the diagram reaches that stage. */
function Point({ text, index, progress }: PointProps) {
  const start = 0.2 + index * 0.22;
  const opacity = useTransform(progress, [start, start + 0.12], [0.18, 1]);
  return (
    <motion.li style={{ opacity }} className="flex gap-3">
      <span aria-hidden="true" className="text-accent">
        +
      </span>
      {text}
    </motion.li>
  );
}

/**
 * The architecture chapter. The words live here; the diagram itself (sources,
 * the stack as the hub, consumers, and the data moving between them) is drawn
 * by the 3D scene as this section scrolls (see StackScene).
 */
export function Systems() {
  const section = useRef<HTMLElement>(null);
  const progress = usePinnedProgress(section);

  return (
    <section
      ref={section}
      id="systems"
      data-chapter="arch"
      className="relative h-[320vh]"
    >
      <div className="sticky top-0 flex h-svh flex-col justify-end px-5 pb-14 sm:px-8 lg:w-[35vw] lg:justify-center lg:pb-0">
        <h2 className="font-mono text-[13px] text-ink-soft">Architecture</h2>
        <p className="mt-3 text-[7.4vw] font-medium leading-[1.05] tracking-[-0.03em] sm:text-[5vw] lg:mt-4 lg:text-[3.1vw]">
          I also design how systems connect.
        </p>
        <p className="mt-4 max-w-md leading-relaxed text-ink-soft lg:mt-5">
          At {architecture.hub} I architected the data lake integrations:{" "}
          {architecture.sources.slice(0, -1).join(", ")} and{" "}
          {architecture.sources.at(-1)} feeding workflows, the AI assistant and
          dynamic apps with live data.
        </p>
        <ul className="mt-5 space-y-1.5 font-mono text-[12px] sm:text-[13px] lg:mt-7">
          {architecture.points.map((text, index) => (
            <Point key={text} text={text} index={index} progress={progress} />
          ))}
        </ul>

        {/* The diagram is drawn in WebGL; this describes it for assistive tech. */}
        <p className="sr-only">
          Diagram: {architecture.sources.join(", ")} connect into{" "}
          {architecture.hub}, which feeds {architecture.consumers.join(", ")}.
        </p>
      </div>
    </section>
  );
}

export default Systems;
