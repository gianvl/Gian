import { motion, useScroll } from "motion/react";
import { useEffect, useState } from "react";
import LocalTime from "./LocalTime";

const chapters = [
  { id: "top", label: "Intro" },
  { id: "work", label: "Work" },
  { id: "systems", label: "Systems" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

/** Index of the last chapter whose top has passed the middle of the viewport. */
function useActiveChapter() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const sections = chapters.map(({ id }) => document.getElementById(id));
    const update = () => {
      const middle = window.innerHeight / 2;
      let index = 0;
      sections.forEach((section, i) => {
        if (section && section.getBoundingClientRect().top <= middle) index = i;
      });
      setActive(index);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return active;
}

/**
 * Fixed frame around the stage: name, nav, chapter counter, progress line.
 * White text with `difference` blending stays readable over paper, type,
 * screenshots and the 3D form alike.
 */
export function Chrome() {
  const { scrollYProgress } = useScroll();
  const active = useActiveChapter();

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex items-baseline justify-between gap-x-8 px-5 py-5 font-mono text-[13px] text-white mix-blend-difference sm:px-8">
        <a href="#top" className="font-medium" aria-label="Gian Vince Limbaga">
          Gian<span className="hidden sm:inline"> Vince Limbaga</span>
        </a>
        <LocalTime
          prefix="Manila "
          className="mr-auto hidden opacity-60 tabular-nums sm:inline"
        />
        <nav aria-label="Primary">
          <ul className="flex gap-4 sm:gap-8">
            {chapters.slice(1).map((chapter, index) => (
              <li key={chapter.id}>
                <a
                  href={`#${chapter.id}`}
                  aria-current={active === index + 1 ? "true" : undefined}
                  className="opacity-60 transition-opacity hover:opacity-100 aria-[current]:opacity-100"
                >
                  {chapter.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <p
        aria-hidden="true"
        className="fixed bottom-5 left-5 z-40 font-mono text-[13px] text-white tabular-nums mix-blend-difference sm:left-8"
      >
        <span>{String(active + 1).padStart(2, "0")}</span>
        <span className="opacity-60">
          {" "}
          / {String(chapters.length).padStart(2, "0")} {chapters[active].label}
        </span>
      </p>

      <motion.div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-40 h-0.5 origin-left bg-accent"
        style={{ scaleX: scrollYProgress }}
      />
    </>
  );
}

export default Chrome;
