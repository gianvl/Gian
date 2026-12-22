/** The four layers of the stack, bottom to top. Index is the layer's position. */
export const layers = [
  { area: "Infrastructure", tools: ["AWS", "GCP", "Docker", "Git"] },
  { area: "Data", tools: ["PostgreSQL", "MongoDB", "Redis"] },
  { area: "Backend", tools: ["Node.js", "NestJS", "Express", "Python", "REST APIs"] },
  { area: "Frontend", tools: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Kotlin + Compose"],
  },
] as const;

export interface Project {
  name: string;
  role: string;
  /** Which layers (bottom to top) this role covered; they light up in the stack. */
  layers: [boolean, boolean, boolean, boolean];
  summary: string;
  url: string;
  image: string;
}

const FULL: Project["layers"] = [true, true, true, true];
const FRONTEND: Project["layers"] = [false, false, false, true];
const BACKEND: Project["layers"] = [false, true, true, false];

export const projects: Project[] = [
  {
    name: "Konek",
    role: "Full stack developer",
    layers: FULL,
    summary:
      "A free-to-enter prize draw platform, with grand draws, prize listings and member accounts.",
    url: "https://konek.now",
    image: "/konek.png",
  },
  {
    name: "Outlink",
    role: "Full stack developer",
    layers: FULL,
    summary:
      "A press placement service that gets brands featured on news sites and influencer channels.",
    url: "https://outlink.pro",
    image: "/outlink.png",
  },
  {
    name: "FriendGPT",
    role: "Frontend developer",
    layers: FRONTEND,
    summary:
      "A chat app for talking with AI characters, browsable by featured, popular and trending.",
    url: "https://friendgpt.ai",
    image: "/friendgpt.png",
  },
  {
    name: "GG Capital",
    role: "Backend developer",
    layers: BACKEND,
    summary:
      "The site for a tokenized venture builder, with token swaps, staking and a liquidity pool.",
    url: "https://ggcapital.xyz",
    image: "/ggcap.png",
  },
  {
    name: "Bible for Lola",
    role: "Side project, Android",
    layers: FRONTEND,
    summary:
      "A simple, ad-free Android Bible I made for my grandmother: English and Tagalog, big text, read aloud, fully offline.",
    url: "https://github.com/gianvl/bible-lola",
    image: "/bible-lola.jpg",
  },
];

/** The integration architecture drawn in the Systems chapter. */
export const architecture = {
  hub: "Doss",
  sources: ["Snowflake", "Databricks", "BigQuery"],
  consumers: ["Workflows", "AI assistant", "Dynamic apps"],
  points: [
    "Compared ODBC and ADBC drivers across all three warehouses",
    "Read-only access by design",
    "Metrics and dashboards for every read path",
  ],
} as const;
