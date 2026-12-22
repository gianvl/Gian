import { motion, useTransform } from "motion/react";
import { useRef } from "react";
import { usePinnedProgress } from "../lib/scroll";

const lines = ["I design", "and build", "end to end."];

export function Intro() {
  const section = useRef<HTMLElement>(null);
  const progress = usePinnedProgress(section);

  // While pinned, the lines pull apart sideways and clear the stage.
  const left = useTransform(progress, [0, 1], ["0vw", "-60vw"]);
  const right = useTransform(progress, [0, 1], ["0vw", "60vw"]);
  const headlineOpacity = useTransform(progress, [0.5, 0.95], [1, 0]);
  const detailOpacity = useTransform(progress, [0, 0.25], [1, 0]);

  return (
    <section
      ref={section}
      id="top"
      data-chapter="intro"
      className="relative h-[220vh]"
    >
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden px-5 sm:px-8 md:justify-start md:pt-[11svh]">
        <motion.h1
          style={{ opacity: headlineOpacity }}
          className="text-[14.5vw] font-medium leading-[0.92] tracking-[-0.05em] whitespace-nowrap md:text-[min(13vw,23svh)]"
        >
          {lines.map((line, index) => (
            <motion.span
              key={line}
              className="block"
              style={{ x: index % 2 === 0 ? left : right }}
            >
              <span className="reveal-word">
                <span style={{ "--i": index * 3 } as React.CSSProperties}>
                  {line}
                </span>
              </span>{" "}
            </motion.span>
          ))}
        </motion.h1>

        <motion.div
          style={{ opacity: detailOpacity }}
          className="absolute inset-x-5 bottom-16 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 sm:inset-x-8"
        >
          <p
            className="rise max-w-sm leading-relaxed text-ink-soft sm:text-lg"
            style={{ "--d": "700ms" } as React.CSSProperties}
          >
            Gian Vince Limbaga, full stack developer and solutions architect in
            Metro Manila. I build web applications and design how systems
            connect.
          </p>
          <p
            className="rise font-mono text-[13px] text-ink-soft"
            style={{ "--d": "900ms" } as React.CSSProperties}
          >
            Scroll <span aria-hidden="true">↓</span>
          </p>
        </motion.div>
      </div>
    </section>
  );
}

export default Intro;
