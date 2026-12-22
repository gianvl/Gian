import { motion, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { layers } from "../lib/content";
import { usePinnedProgress } from "../lib/scroll";

const statement =
  "I'm a full stack developer and solutions architect. I take web applications from first concept to production, and design how they connect to the systems around them.".split(
    " "
  );

// Share of the pinned scroll spent lighting up the statement.
const READ_START = 0.04;
const READ_END = 0.46;

interface WordProps {
  word: string;
  index: number;
  progress: MotionValue<number>;
}

/** A word that goes from faint to full as the scroll reaches it. */
function Word({ word, index, progress }: WordProps) {
  const span = (READ_END - READ_START) / statement.length;
  const start = READ_START + index * span;
  const opacity = useTransform(progress, [start, start + span * 2], [0.16, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

export function About() {
  const section = useRef<HTMLElement>(null);
  const progress = usePinnedProgress(section);
  // The statement clears before the stack opens up beside it (see StackScene).
  const statementOpacity = useTransform(progress, [0.5, 0.6], [1, 0]);

  return (
    <section
      ref={section}
      id="about"
      data-chapter="about"
      className="relative h-[320vh]"
    >
      <div className="sticky top-0 flex h-svh flex-col justify-end px-5 pb-16 sm:px-8 lg:justify-center lg:pb-0 lg:pl-[46vw]">
        <motion.div style={{ opacity: statementOpacity }}>
          <h2 className="font-mono text-[13px] text-ink-soft">About</h2>
          <p className="mt-5 text-[7vw] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[5.2vw] lg:text-[3.4vw]">
            {statement.map((word, index) => (
              <Word key={index} word={word} index={index} progress={progress} />
            ))}
          </p>
        </motion.div>

        {/* The 3D stack shows this visually; this copy is for assistive tech. */}
        <dl className="sr-only">
          {[...layers].reverse().map((layer) => (
            <div key={layer.area}>
              <dt>{layer.area}</dt>
              <dd>{layer.tools.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export default About;
