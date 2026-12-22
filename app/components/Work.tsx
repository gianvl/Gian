import { motion, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { projects, type Project } from "../lib/content";
import { smoothstep, usePinnedProgress } from "../lib/scroll";

const domain = (url: string) => new URL(url).hostname;
const two = (value: number) => String(value).padStart(2, "0");

interface SceneProps {
  project: Project;
  index: number;
  /** Scroll position measured in projects: 0 is the first, 1 the second. */
  position: MotionValue<number>;
}

/**
 * The words for one project. Its screenshot is not here: the 3D stack lifts
 * its screen off and presents it (see StackScene).
 */
function ProjectScene({ project, index, position }: SceneProps) {
  // 1 while this project holds the stage, 0 once a neighbour has taken over.
  const presence = useTransform(
    position,
    (value) => 1 - smoothstep(0.18, 0.5, Math.abs(value - index))
  );
  const visibility = useTransform(presence, (value) =>
    value > 0.03 ? "visible" : "hidden"
  );
  const opacity = useTransform(presence, [0.45, 1], [0, 1]);
  const y = useTransform(position, (value) => (index - value) * 60);

  return (
    <motion.article
      style={{ visibility, opacity, y }}
      className="absolute inset-x-5 top-[calc(28svh+33vw+1.25rem)] sm:inset-x-8 lg:inset-y-0 lg:right-auto lg:flex lg:w-[24vw] lg:flex-col lg:justify-center lg:pb-[13vw]"
    >
      <p className="font-mono text-[13px] text-ink-soft tabular-nums">
        {two(index + 1)} / {two(projects.length)}
      </p>
      <h3 className="mt-2 text-3xl font-medium tracking-[-0.02em] lg:mt-3 lg:text-4xl">
        {project.name}
      </h3>
      <p className="mt-2 max-w-sm leading-relaxed text-ink-soft lg:mt-4">
        {project.summary}
      </p>
      <dl className="mt-4 space-y-1.5 font-mono text-[13px] lg:mt-8">
        <div className="flex gap-4">
          <dt className="w-10 text-ink-soft">Role</dt>
          <dd>{project.role}</dd>
        </div>
        <div className="flex gap-4">
          <dt className="w-10 text-ink-soft">Site</dt>
          <dd>
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="link"
            >
              {domain(project.url)}
              <span aria-hidden="true"> ↗</span>
            </a>
          </dd>
        </div>
      </dl>
    </motion.article>
  );
}

export function Work() {
  const section = useRef<HTMLElement>(null);
  const progress = usePinnedProgress(section);
  const position = useTransform(
    progress,
    (value) => value * (projects.length - 1)
  );
  // Vertical scroll drives the giant names sideways, one screen per project.
  const stripX = useTransform(position, (value) => `${-value * 100}vw`);

  return (
    <section
      ref={section}
      id="work"
      data-chapter="work"
      className="relative"
      style={{ height: `${projects.length * 120 + 100}vh` }}
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <h2 className="sr-only">Selected work</h2>

        <motion.div
          aria-hidden="true"
          style={{ x: stripX }}
          className="absolute bottom-0 left-0 flex translate-y-[16%] text-[17vw] font-medium leading-none tracking-[-0.05em] whitespace-nowrap"
        >
          {projects.map((project) => (
            <span key={project.name} className="w-screen shrink-0 text-center">
              {project.name}
            </span>
          ))}
        </motion.div>

        {projects.map((project, index) => (
          <ProjectScene
            key={project.name}
            project={project}
            index={index}
            position={position}
          />
        ))}
      </div>
    </section>
  );
}

export default Work;
