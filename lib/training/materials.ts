// Course materials (slides, PDF, PPTX, video) for Training academy courses.
// Content lives in content/training/<slug>.json; files are built into
// public/training/<slug>/ by tools/training-materials/build.sh.
// Courses are matched by title because course codes differ per tenant.

export type MaterialSlide = { heading: string; points: string[]; say?: string; sources?: string[] };
export type MaterialCheck = { q: string; options: string[]; answer: number; why?: string };
export type CourseMaterial = {
  code: string;
  title: string;
  hours?: number | null;
  pass_mark?: number | null;
  validity_months?: number | null;
  status?: string;
  summary?: string;
  lessons: { title: string; objective?: string; slides: MaterialSlide[]; check?: MaterialCheck[] }[];
  practicals?: { title: string; steps: string[]; pass_criteria: string[] }[];
  sources?: { id: string; title: string; publisher: string; url: string; section?: string }[];
  review_notes?: string[];
};

type Entry = { slug: string; title: string; load: () => Promise<{ default: unknown }> };

export const materials: Entry[] = [
  { slug: "fire-medical", title: "Fire, medical and emergency response", load: () => import("@/content/training/fire-medical.json") },
  { slug: "karnataka-law", title: "Karnataka guard basics: role, law and limits", load: () => import("@/content/training/karnataka-law.json") },
  { slug: "women-child-safety", title: "Women and child safety, conduct and calming people down", load: () => import("@/content/training/women-child-safety.json") },
  { slug: "access-patrol-report", title: "Access control, patrolling and report writing", load: () => import("@/content/training/access-patrol-report.json") },
];

/** The overview video every course page shows (one for all induction courses). */
export const overviewVideo = { src: "/training/overview/sdc-induction-overview.mp4", captions: "/training/overview/sdc-induction-overview.vtt", poster: "/training/overview/poster.jpg" };

const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();

export function materialSlugFor(title?: string) {
  if (!title) return null;
  const t = norm(title);
  return materials.find((m) => norm(m.title) === t)?.slug ?? null;
}

export async function loadMaterial(slug: string): Promise<CourseMaterial | null> {
  const e = materials.find((m) => m.slug === slug);
  if (!e) return null;
  return (await e.load()).default as CourseMaterial;
}
