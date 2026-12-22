import type { Route } from "./+types/home";
import { MotionConfig } from "motion/react";
import { lazy, Suspense, useEffect, useState } from "react";
import Chrome from "../components/Chrome";
import Intro from "../components/Intro";
import Work from "../components/Work";
import Systems from "../components/Systems";
import About from "../components/About";
import Contact from "../components/Contact";
import StackLabels from "../components/StackLabels";

// three.js is client-only and heavy: load it after hydration, in its own chunk.
const StackScene = lazy(() => import("../components/StackScene"));

function ClientStackScene() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <StackScene />
    </Suspense>
  );
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Gian Vince Limbaga | Full Stack Developer & Solutions Architect" },
    { name: "description", content: "Gian Vince Limbaga is a Full Stack Developer and Solutions Architect based in Metro Manila, Philippines. He builds web applications and designs the integrations between systems." },
    { name: "keywords", content: "Gian Vince Limbaga, Full Stack Developer, Solutions Architect, Web Developer, React Developer, Manila, Philippines" },
    { property: "og:title", content: "Gian Vince Limbaga | Full Stack Developer & Solutions Architect" },
    { property: "og:description", content: "Full Stack Developer and Solutions Architect based in Metro Manila, Philippines." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://www.gianvince.xyz" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: "Gian Vince Limbaga | Full Stack Developer & Solutions Architect" },
    { name: "twitter:description", content: "Full Stack Developer and Solutions Architect based in Metro Manila, Philippines." },
  ];
}

/*
 * The page is a stage, not a document. Each chapter is a tall section whose
 * content is pinned to the viewport, so scrolling plays the scene instead of
 * moving the page. Above it all sits one 3D object, a literal "full stack",
 * which travels between chapters and changes with them.
 */
export default function Home() {
  return (
    <MotionConfig reducedMotion="user">
      <Chrome />
      <main>
        <Intro />
        <Work />
        <Systems />
        <About />
        <Contact />
      </main>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      >
        <ClientStackScene />
      </div>
      <StackLabels />
      {/* Positioned over the presented screenshot by the scene. */}
      <a
        data-card-link
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none fixed z-[36] block"
      />
    </MotionConfig>
  );
}
