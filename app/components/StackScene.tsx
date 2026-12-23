import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { projects } from "../lib/content";

/*
 * The site's centrepiece: a literal "full stack". Four slabs (infrastructure,
 * data, backend, frontend) with a screen on top that shows a project.
 *
 * It lives on a fixed full-viewport canvas and is driven by scroll:
 *   intro    the stack drops into place, then explodes apart with labels
 *   work     the screen lifts off to present each project, and the layers
 *            that project's role covered light up
 *   systems  the stack becomes the hub of an architecture diagram: sources
 *            feed it, it feeds consumers, and data moves along the lines
 *   about    the stack opens again, each layer annotated with its tools
 *   contact  everything closes up, fully lit
 *
 * The camera is orthographic at zoom 1, so one world unit is one CSS pixel
 * and the origin is the centre of the viewport.
 */

// Slab proportions, in units of its width.
const SLAB_H = 0.11;
const SLAB_D = 0.75; // 4:3 footprint, to match the screenshots
const CARD_H = 0.02;
const ISO_X = 0.6155; // 35.26°: classic isometric pitch
const ISO_Y = -Math.PI / 4;

const HALFTONE = /* glsl */ `
// Coverage of a rotated dot screen. value: 0 = no dots, 1 = solid.
float halftone(vec2 frag, float cell, float value) {
  vec2 g = fract(mat2(0.7071, -0.7071, 0.7071, 0.7071) * frag / cell) - 0.5;
  float r = sqrt(clamp(value, 0.0, 1.0)) * 0.62;
  float aa = 1.0 / cell;
  return 1.0 - smoothstep(r - aa, r + aa, length(g));
}

// 1 on the outline of the unit box's faces, about 1.5px wide.
float outline(vec3 p, vec3 n) {
  vec3 edge = (0.5 - abs(p)) / max(fwidth(p), vec3(1e-5));
  // Ignore the axis this face is perpendicular to.
  edge += step(0.5, abs(n)) * 1e5;
  return 1.0 - smoothstep(0.8, 1.8, min(edge.x, min(edge.y, edge.z)));
}
`;

const vertexShader = /* glsl */ `
varying vec3 vLocal;
varying vec3 vLocalNormal;
varying vec3 vViewNormal;

void main() {
  vLocal = position;
  vLocalNormal = normal;
  vViewNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const slabFragment = /* glsl */ `
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform float uCell;
uniform float uLit;
uniform float uLayer;
varying vec3 vLocal;
varying vec3 vLocalNormal;
varying vec3 vViewNormal;

${HALFTONE}

float lines(float coord, float count) {
  float c = coord * count;
  return 1.0 - smoothstep(0.0, 1.3, abs(fract(c) - 0.5) / max(fwidth(c), 1e-5));
}

// A motif on each slab's top face hinting at what the layer is.
float motif(vec2 p) {
  float inside = step(abs(p.x), 0.4) * step(abs(p.y), 0.38);
  if (uLayer < 0.5) {
    // Infrastructure: a rack grid.
    return inside * max(lines(p.x + 0.5, 6.0), lines(p.y + 0.5, 4.0));
  }
  if (uLayer < 1.5) {
    // Data: table rows.
    return inside * lines(p.y + 0.5, 8.0);
  }
  if (uLayer < 2.5) {
    // Backend: a field of nodes.
    vec2 cell = vec2(p.x + 0.5, p.y + 0.5) * vec2(8.0, 6.0);
    float d = length(fract(cell) - 0.5);
    return inside * (1.0 - smoothstep(0.16, 0.16 + fwidth(d) * 1.5, d));
  }
  return 0.0; // Frontend: the screen sits on it.
}

void main() {
  vec3 n = normalize(vViewNormal);
  float lit = dot(n, normalize(vec3(-0.45, 0.75, 0.5))) * 0.5 + 0.5;
  float shade = pow(1.0 - lit, 1.4) * 1.5;

  vec3 color = mix(uPaper, uAccent, uLit);
  color = mix(color, uInk, halftone(gl_FragCoord.xy, uCell, shade));
  if (vLocalNormal.y > 0.5) {
    color = mix(color, uInk, motif(vLocal.xz) * 0.9);
  }
  color = mix(color, uInk, outline(vLocal, vLocalNormal));
  gl_FragColor = vec4(color, 1.0);
}
`;

const cardFragment = /* glsl */ `
uniform vec3 uInk;
uniform float uCell;
uniform float uMix;
uniform sampler2D uFrom;
uniform sampler2D uTo;
varying vec3 vLocal;
varying vec3 vLocalNormal;

${HALFTONE}

void main() {
  vec3 color = uInk;
  if (vLocalNormal.y > 0.5) {
    // The image's top edge is the slab's far edge, so it reads upright both
    // lying on the stack and stood up facing the viewer.
    vec2 uv = vec2(vLocal.x + 0.5, 0.5 - vLocal.z);
    // Swap screenshots through a halftone dissolve.
    float swap = halftone(gl_FragCoord.xy, uCell * 1.4, uMix);
    color = mix(texture2D(uFrom, uv).rgb, texture2D(uTo, uv).rgb, swap);
  }
  color = mix(color, uInk, outline(vLocal, vLocalNormal));
  gl_FragColor = vec4(color, 1.0);
}
`;

type RGB = [number, number, number];

function readCssColor(name: string, fallback: RGB): RGB {
  const hex = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return fallback;
  const value = parseInt(match[1], 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

const readTheme = () => ({
  paper: readCssColor("--paper", [0.07, 0.07, 0.07]),
  ink: readCssColor("--ink", [0.93, 0.92, 0.9]),
  accent: readCssColor("--accent", [1, 0.57, 0.26]),
});

function useTheme() {
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setTheme(readTheme());
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return theme;
}

/*
 * Where the stack sits at each stop. x and y are offsets from the centre of
 * the viewport as fractions of its width and height (y up). size is a slab's
 * width as a fraction of the viewport's height (landscape) or width
 * (portrait). gap is the space between slabs, in slab widths.
 */
interface Pose {
  x: number;
  y: number;
  size: number;
  gap: number;
}

interface Layout {
  introRest: Pose;
  introOpen: Pose;
  work: Pose;
  /** The stack as the hub of the architecture diagram. */
  arch: Pose;
  /** Diagram nodes: column x for each side, row y for each node, node size. */
  diagram: { sources: number; consumers: number; rows: number[]; node: number };
  about: Pose;
  aboutOpen: Pose;
  contact: Pose;
  /** Centre of the presented screenshot. */
  card: { x: number; y: number };
  /** Width of the presented screenshot, in pixels. */
  cardWidth: (width: number, height: number) => number;
}

const LANDSCAPE: Layout = {
  introRest: { x: 0.3, y: -0.03, size: 0.4, gap: 0.03 },
  introOpen: { x: -0.12, y: 0, size: 0.44, gap: 0.24 },
  work: { x: 0.385, y: 0.0, size: 0.2, gap: 0.12 },
  arch: { x: 0.17, y: 0.05, size: 0.15, gap: 0.03 },
  diagram: { sources: -0.07, consumers: 0.4, rows: [0.27, 0.05, -0.17], node: 0.085 },
  about: { x: -0.27, y: -0.02, size: 0.46, gap: 0.03 },
  aboutOpen: { x: -0.27, y: -0.02, size: 0.44, gap: 0.26 },
  contact: { x: 0.3, y: -0.3, size: 0.62, gap: 0.03 },
  card: { x: 0.03, y: 0.08 },
  cardWidth: (width, height) => Math.min(0.44 * width, 0.58 * height * (4 / 3)),
};

const PORTRAIT: Layout = {
  introRest: { x: 0.1, y: 0.22, size: 0.5, gap: 0.03 },
  introOpen: { x: -0.25, y: 0.02, size: 0.42, gap: 0.32 },
  work: { x: 0.34, y: -0.31, size: 0.2, gap: 0.12 },
  arch: { x: 0, y: 0.25, size: 0.2, gap: 0.03 },
  diagram: { sources: -0.33, consumers: 0.33, rows: [0.37, 0.25, 0.13], node: 0.11 },
  about: { x: 0, y: 0.22, size: 0.5, gap: 0.03 },
  aboutOpen: { x: -0.27, y: 0.04, size: 0.38, gap: 0.68 },
  contact: { x: 0.18, y: -0.3, size: 0.72, gap: 0.03 },
  card: { x: 0, y: 0.22 },
  cardWidth: (width) => 0.88 * width,
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number, from = 0, to = 1) =>
  THREE.MathUtils.smoothstep(value, from, to);
const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: THREE.MathUtils.lerp(a.x, b.x, t),
  y: THREE.MathUtils.lerp(a.y, b.y, t),
  size: THREE.MathUtils.lerp(a.size, b.size, t),
  gap: THREE.MathUtils.lerp(a.gap, b.gap, t),
});

/** How far the page has scrolled through each chapter. */
function readScroll(sections: Record<string, HTMLElement | undefined>) {
  const viewport = window.innerHeight;
  // 0 to 1 while the chapter is pinned.
  const pinned = (name: string) => {
    const box = sections[name]?.getBoundingClientRect();
    return box ? clamp01(-box.top / Math.max(1, box.height - viewport)) : 0;
  };
  // 0 to 1 while the chapter rises into view from below.
  const entered = (name: string) => {
    const box = sections[name]?.getBoundingClientRect();
    return box ? clamp01((viewport - box.top) / viewport) : 0;
  };
  return {
    intro: pinned("intro"),
    workIn: entered("work"),
    work: pinned("work"),
    archIn: entered("arch"),
    arch: pinned("arch"),
    aboutIn: entered("about"),
    about: pinned("about"),
    contactIn: entered("contact"),
  };
}

const FACE_VIEWER = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(Math.PI / 2, 0, 0)
);
const ISO = new THREE.Euler(ISO_X, ISO_Y, 0);
const NODE_COUNT = 6; // three sources, then three consumers
const PACKETS_PER_LINE = 2;

const CORNERS = [
  [0.5, 0.5],
  [0.5, -0.5],
  [-0.5, 0.5],
  [-0.5, -0.5],
];

function Stack({ still }: { still: boolean }) {
  const theme = useTheme();
  const rig = useRef<THREE.Group>(null);
  const slabs = useRef<(THREE.Mesh | null)[]>([]);
  const card = useRef<THREE.Group>(null);
  const nodes = useRef<(THREE.Mesh | null)[]>([]);
  const live = useRef<Pose | null>(null);
  const present = useRef(0);
  const age = useRef(0);
  const pointer = useRef({ x: 0, y: 0, energy: 0 });
  const dom = useRef<{
    sections: Record<string, HTMLElement | undefined>;
    labels: HTMLElement | null;
    label: HTMLElement[];
    tools: HTMLElement[];
    nodeLabel: HTMLElement[];
    link: HTMLAnchorElement | null;
  } | null>(null);

  const textures = useMemo(
    () =>
      projects.map((project) => {
        const texture = new THREE.TextureLoader().load(project.image);
        // The shaders write sRGB values straight to the canvas.
        texture.colorSpace = THREE.NoColorSpace;
        texture.anisotropy = 8;
        return texture;
      }),
    []
  );

  // Materials are built by hand and their uniforms mutated directly each
  // frame. (Passing a uniforms object as a JSX prop copies it, so later
  // changes to plain values never reach the shader.)
  const slabMaterials = useMemo(
    () =>
      [0, 1, 2, 3].map(
        (layer) =>
          new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader: slabFragment,
            uniforms: {
              uPaper: { value: new THREE.Vector3() },
              uInk: { value: new THREE.Vector3() },
              uAccent: { value: new THREE.Vector3() },
              uCell: { value: 10 },
              uLit: { value: 0 },
              uLayer: { value: layer },
            },
          })
      ),
    []
  );

  // Diagram nodes reuse the slab look: sources carry the "table rows" motif.
  const nodeMaterials = useMemo(
    () =>
      Array.from({ length: NODE_COUNT }, (_, index) => {
        const material = slabMaterials[0].clone();
        material.uniforms.uLayer.value = index < 3 ? 1 : 3;
        return material;
      }),
    [slabMaterials]
  );

  // Connectors (one segment per node) and the packets that travel along them.
  const wires = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(NODE_COUNT * 2 * 3), 3)
    );
    const material = new THREE.LineBasicMaterial({ toneMapped: false });
    const lines = new THREE.LineSegments(geometry, material);
    lines.frustumCulled = false;
    return lines;
  }, []);

  const packets = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array(NODE_COUNT * PACKETS_PER_LINE * 3),
        3
      )
    );
    const material = new THREE.PointsMaterial({
      size: 8,
      sizeAttenuation: false,
      toneMapped: false,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    return points;
  }, []);

  const cardMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: cardFragment,
        uniforms: {
          uInk: { value: new THREE.Vector3() },
          uCell: { value: 10 },
          uMix: { value: 0 },
          uFrom: { value: textures[0] },
          uTo: { value: textures[0] },
        },
      }),
    [textures]
  );

  useEffect(
    () => () => {
      slabMaterials.forEach((material) => material.dispose());
      nodeMaterials.forEach((material) => material.dispose());
      wires.geometry.dispose();
      wires.material.dispose();
      packets.geometry.dispose();
      packets.material.dispose();
      cardMaterial.dispose();
      textures.forEach((texture) => texture.dispose());
    },
    [slabMaterials, nodeMaterials, wires, packets, cardMaterial, textures]
  );

  useEffect(() => {
    for (const { uniforms } of [...slabMaterials, ...nodeMaterials]) {
      uniforms.uPaper.value.fromArray(theme.paper);
      uniforms.uInk.value.fromArray(theme.ink);
      uniforms.uAccent.value.fromArray(theme.accent);
    }
    cardMaterial.uniforms.uInk.value.fromArray(theme.ink);
    wires.material.color.setRGB(...theme.ink, THREE.SRGBColorSpace);
    packets.material.color.setRGB(...theme.accent, THREE.SRGBColorSpace);
  }, [theme, slabMaterials, nodeMaterials, cardMaterial, wires, packets]);

  useEffect(() => {
    const sections: Record<string, HTMLElement> = {};
    document
      .querySelectorAll<HTMLElement>("[data-chapter]")
      .forEach((element) => {
        sections[element.dataset.chapter!] = element;
      });
    dom.current = {
      sections,
      labels: document.querySelector("[data-stack-labels]"),
      label: Array.from(document.querySelectorAll("[data-layer-label]")),
      tools: Array.from(document.querySelectorAll("[data-layer-tools]")),
      nodeLabel: Array.from(document.querySelectorAll("[data-node-label]")),
      link: document.querySelector("[data-card-link]"),
    };
  }, []);

  useEffect(() => {
    if (still) return;
    const p = pointer.current;
    const onMove = (event: PointerEvent) => {
      p.x = (event.clientX / window.innerWidth) * 2 - 1;
      p.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onDown = () => {
      p.energy = 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [still]);

  const scratch = useMemo(
    () => ({
      rest: new THREE.Vector3(),
      shown: new THREE.Vector3(),
      point: new THREE.Vector3(),
    }),
    []
  );

  useFrame((state, delta) => {
    const group = rig.current;
    const screen = card.current;
    const page = dom.current;
    if (!group || !screen || !page) return;

    const dt = Math.min(delta, 0.05);
    const { width, height } = state.size;
    const portrait = width < height * 0.8;
    const layout = portrait ? PORTRAIT : LANDSCAPE;
    const scroll = readScroll(page.sections);
    const p = pointer.current;
    age.current += dt;

    // --- Where the stack is, and how far apart its layers are ---------------
    const introOpen = smooth(scroll.intro, 0.35, 0.85);
    const aboutOpen = smooth(scroll.about, 0.52, 0.8);
    let target = mixPose(layout.introRest, layout.introOpen, introOpen);
    target = mixPose(target, layout.work, smooth(scroll.workIn));
    target = mixPose(target, layout.arch, smooth(scroll.archIn));
    target = mixPose(
      target,
      mixPose(layout.about, layout.aboutOpen, aboutOpen),
      smooth(scroll.aboutIn)
    );
    target = mixPose(target, layout.contact, smooth(scroll.contactIn));

    const ease = live.current ? 1 - Math.exp(-8 * dt) : 1;
    const pose = (live.current = mixPose(live.current ?? target, target, ease));
    const size = pose.size * (portrait ? width : height);

    p.energy *= Math.exp(-dt * 2.5);
    const breathing = still ? 0 : Math.sin(age.current * 1.1) * 0.006;
    const gap = pose.gap + breathing + p.energy * 0.08;

    group.position.set(pose.x * width, pose.y * height, 0);
    group.scale.setScalar(size);
    group.rotation.set(
      ISO_X + (still ? 0 : p.y * 0.1),
      ISO_Y + (still ? 0 : p.x * 0.16),
      0
    );

    // --- Layers: build-in on load, spacing, and which are lit ---------------
    const position = scroll.work * (projects.length - 1);
    const active = Math.round(position);
    const inWork =
      smooth(scroll.workIn, 0.6, 1) * (1 - smooth(scroll.archIn, 0, 0.4));
    const cell = THREE.MathUtils.clamp(width / 200, 3.5, 6) * state.viewport.dpr;

    // Each piece falls in from above, bottom layer first.
    const drop = (order: number) => {
      if (still) return 0;
      const t = clamp01((age.current - 0.15 - order * 0.14) / 0.9);
      return Math.pow(1 - t, 3) * 3;
    };

    slabs.current.forEach((slab, index) => {
      if (!slab) return;
      slab.position.y = (index - 1.5) * (SLAB_H + gap) + drop(index);
      const { uniforms } = slabMaterials[index];
      const lit = Math.max(
        projects[active].layers[index] ? inWork : 0,
        smooth(scroll.contactIn, 0.5, 1)
      );
      uniforms.uLit.value = THREE.MathUtils.damp(uniforms.uLit.value, lit, 6, dt);
      uniforms.uCell.value = cell;
    });

    // --- The screen: rests on the stack, lifts off to present a project -----
    const hold = 1 - smooth(Math.abs(position - active), 0.18, 0.5);
    const wanted = hold * inWork;
    present.current = THREE.MathUtils.damp(present.current, wanted, 10, dt);
    const shown = smooth(present.current);

    group.updateMatrixWorld();
    const restY = 1.5 * (SLAB_H + gap) + SLAB_H / 2 + gap * 0.5 + drop(4);
    scratch.rest.set(0, restY, 0).applyMatrix4(group.matrixWorld);
    const cardWidth = layout.cardWidth(width, height);
    scratch.shown.set(layout.card.x * width, layout.card.y * height, 600);

    screen.position.lerpVectors(scratch.rest, scratch.shown, shown);
    // A small arc on the way up, so it peels off rather than slides.
    screen.position.y += Math.sin(shown * Math.PI) * size * 0.25;
    screen.quaternion.slerpQuaternions(group.quaternion, FACE_VIEWER, shown);
    screen.scale.setScalar(THREE.MathUtils.lerp(size, cardWidth, shown));

    const from = Math.min(Math.floor(position), projects.length - 2);
    const screenUniforms = cardMaterial.uniforms;
    screenUniforms.uFrom.value = textures[from];
    screenUniforms.uTo.value = textures[from + 1];
    screenUniforms.uMix.value = smooth(position - from, 0.42, 0.58);
    screenUniforms.uCell.value = cell;

    // --- The architecture diagram -------------------------------------------
    // Sources appear as the chapter arrives, wire into the hub (the stack),
    // then the hub wires out to consumers, which light up as data reaches them.
    const leaving = 1 - smooth(scroll.aboutIn, 0, 0.5);
    const hubX = pose.x * width;
    const hubY = pose.y * height;
    const nodeSize = layout.diagram.node * (portrait ? width : height);
    const wire = wires.geometry.attributes.position as THREE.BufferAttribute;
    const dots = packets.geometry.attributes.position as THREE.BufferAttribute;
    packets.material.size = 7 * state.viewport.dpr;

    for (let index = 0; index < NODE_COUNT; index++) {
      const isSource = index < 3;
      const row = index % 3;
      const appear =
        leaving *
        (isSource
          ? smooth(scroll.archIn, 0.45 + row * 0.1, 0.8 + row * 0.1)
          : smooth(scroll.arch, 0.28 + row * 0.05, 0.45 + row * 0.05));
      const drawn =
        leaving *
        (isSource ? smooth(scroll.arch, 0.04, 0.28) : smooth(scroll.arch, 0.3, 0.55));
      const column = isSource ? layout.diagram.sources : layout.diagram.consumers;
      const x = column * width;
      const y = layout.diagram.rows[row] * height;

      const node = nodes.current[index];
      if (node) {
        const bob = still ? 0 : Math.sin(age.current * 1.3 + index) * nodeSize * 0.04;
        node.visible = appear > 0.001;
        node.position.set(x, y + bob, 0);
        node.scale.set(nodeSize, nodeSize * 0.5, nodeSize * SLAB_D).multiplyScalar(appear);
        const { uniforms } = nodeMaterials[index];
        uniforms.uCell.value = cell;
        uniforms.uLit.value = isSource ? 0 : smooth(scroll.arch, 0.55, 0.75);
      }

      // Data flows source -> hub -> consumer, so each wire grows that way.
      const fromX = isSource ? x : hubX;
      const fromY = isSource ? y : hubY;
      const toX = isSource ? hubX : x;
      const toY = isSource ? hubY : y;
      wire.setXYZ(index * 2, fromX, fromY, -400);
      wire.setXYZ(
        index * 2 + 1,
        fromX + (toX - fromX) * drawn,
        fromY + (toY - fromY) * drawn,
        -400
      );

      for (let k = 0; k < PACKETS_PER_LINE; k++) {
        const travel = still
          ? (k + 0.5) / PACKETS_PER_LINE
          : (age.current * 0.45 + k / PACKETS_PER_LINE + index * 0.17) % 1;
        const flowing = drawn > 0.98;
        dots.setXYZ(
          index * PACKETS_PER_LINE + k,
          flowing ? fromX + (toX - fromX) * travel : 1e6,
          flowing ? fromY + (toY - fromY) * travel : 1e6,
          -350
        );
      }

      const name = page.nodeLabel[index];
      if (name) {
        name.style.opacity = appear.toFixed(3);
        name.style.transform = `translate3d(${(width / 2 + x).toFixed(1)}px, ${(height / 2 - y + nodeSize * 0.62 + 6).toFixed(1)}px, 0) translateX(-50%)`;
      }
    }
    wire.needsUpdate = true;
    dots.needsUpdate = true;

    // The hub's own name, under the stack.
    const hubName = page.nodeLabel[NODE_COUNT];
    if (hubName) {
      const visible = leaving * smooth(scroll.archIn, 0.7, 1);
      hubName.style.opacity = visible.toFixed(3);
      hubName.style.transform = `translate3d(${(width / 2 + hubX).toFixed(1)}px, ${(height / 2 - hubY + size * 0.8 + 6).toFixed(1)}px, 0) translateX(-50%)`;
    }

    // --- DOM that follows the scene -----------------------------------------
    // Layer callouts: pinned to each slab's rightmost corner.
    const names = Math.max(
      introOpen * (1 - smooth(scroll.workIn, 0, 0.35)),
      aboutOpen * (1 - smooth(scroll.contactIn, 0, 0.35))
    );
    const tools = aboutOpen * (1 - smooth(scroll.contactIn, 0, 0.35));
    if (page.labels) page.labels.style.opacity = names.toFixed(3);
    slabs.current.forEach((slab, index) => {
      const label = page.label[index];
      if (!slab || !label || names < 0.01) return;
      let x = -Infinity;
      let y = 0;
      for (const [cx, cz] of CORNERS) {
        scratch.point.set(cx, 0, cz).applyMatrix4(slab.matrixWorld);
        scratch.point.project(state.camera);
        if (scratch.point.x > x) {
          x = scratch.point.x;
          y = scratch.point.y;
        }
      }
      const left = (x * 0.5 + 0.5) * width + 10;
      const top = (-y * 0.5 + 0.5) * height;
      label.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) translateY(-50%)`;
      if (page.tools[index]) page.tools[index].style.opacity = tools.toFixed(3);
    });

    // A real link laid over the presented screenshot.
    if (page.link) {
      const clickable = shown > 0.8;
      page.link.style.pointerEvents = clickable ? "auto" : "none";
      if (clickable) {
        const cardHeight = cardWidth * SLAB_D;
        page.link.style.width = `${cardWidth}px`;
        page.link.style.height = `${cardHeight}px`;
        page.link.style.left = `${width / 2 + layout.card.x * width - cardWidth / 2}px`;
        page.link.style.top = `${height / 2 - layout.card.y * height - cardHeight / 2}px`;
        if (page.link.getAttribute("href") !== projects[active].url) {
          page.link.setAttribute("href", projects[active].url);
        }
      }
    }
  });

  return (
    <>
      <group ref={rig}>
        {slabMaterials.map((material, index) => (
          <mesh
            key={index}
            ref={(mesh) => {
              slabs.current[index] = mesh;
            }}
            material={material}
            scale={[1, SLAB_H, SLAB_D]}
          >
            <boxGeometry />
          </mesh>
        ))}
      </group>
      <group ref={card}>
        <mesh material={cardMaterial} scale={[1, CARD_H, SLAB_D]}>
          <boxGeometry />
        </mesh>
      </group>
      {nodeMaterials.map((material, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            nodes.current[index] = mesh;
          }}
          material={material}
          rotation={ISO}
          visible={false}
        >
          <boxGeometry />
        </mesh>
      ))}
      <primitive object={wires} />
      <primitive object={packets} />
    </>
  );
}

export default function StackScene() {
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <div
      className={`h-full w-full transition-opacity duration-700 ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    >
      <Canvas
        orthographic
        // The canvas covers the viewport. It must not take pointer events
        // (react-three-fiber enables them by default) or it blocks every
        // link underneath it.
        style={{ pointerEvents: "none" }}
        dpr={[1, 2]}
        camera={{ zoom: 1, position: [0, 0, 2000], near: 1, far: 6000 }}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        onCreated={() => setReady(true)}
      >
        <Stack still={reducedMotion} />
      </Canvas>
    </div>
  );
}
