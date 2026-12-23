import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef } from "react";
import LocalTime from "./LocalTime";

const email = "vlimbaga49@gmail.com";
const letters = email.split("");

interface LetterProps {
  letter: string;
  index: number;
  progress: MotionValue<number>;
}

/** One character of the address, rising into place in sequence. */
function Letter({ letter, index, progress }: LetterProps) {
  const start = 0.3 + (index / letters.length) * 0.4;
  const y = useTransform(progress, [start, start + 0.22], ["105%", "0%"]);
  return (
    <motion.span className="inline-block" style={{ y }}>
      {letter}
    </motion.span>
  );
}

export function Contact() {
  const section = useRef<HTMLElement>(null);
  // Starts as the section enters from below, so the address assembles on arrival.
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start end", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.35,
  });
  const detailOpacity = useTransform(progress, [0.75, 0.95], [0, 1]);

  return (
    <section
      ref={section}
      id="contact"
      data-chapter="contact"
      className="relative h-[170vh]"
    >
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden px-5 pt-24 sm:px-8 sm:pt-28">
        <h2 className="font-mono text-[13px] text-ink-soft">Contact</h2>

        <a
          href={`mailto:${email}`}
          aria-label={email}
          className="mt-[5svh] block overflow-hidden pb-[0.14em] text-[8.3vw] font-medium leading-none tracking-[-0.05em] whitespace-nowrap transition-colors hover:text-accent"
        >
          <span aria-hidden="true">
            {letters.map((letter, index) => (
              <Letter
                key={index}
                letter={letter}
                index={index}
                progress={progress}
              />
            ))}
          </span>
        </a>

        <motion.div style={{ opacity: detailOpacity }} className="mt-8 max-w-md">
          <p className="leading-relaxed text-ink-soft sm:text-lg">
            Email is the best way to reach me. I'm also on{" "}
            <a
              href="https://www.linkedin.com/in/gian-vince-limbaga-b402ab356/"
              target="_blank"
              rel="noopener noreferrer"
              className="link text-ink"
            >
              LinkedIn
            </a>{" "}
            and{" "}
            <a
              href="https://t.me/dylimann"
              target="_blank"
              rel="noopener noreferrer"
              className="link text-ink"
            >
              Telegram
            </a>
            .
          </p>
          <p className="mt-6 flex flex-col gap-1 font-mono text-[13px] text-ink-soft">
            <span>Metro Manila, Philippines (UTC+8)</span>
            <LocalTime suffix=" local time" className="tabular-nums" />
            <span>© {new Date().getFullYear()} Gian Vince Limbaga</span>
          </p>
        </motion.div>
      </div>
    </section>
  );
}

export default Contact;
