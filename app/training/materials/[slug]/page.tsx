import { notFound } from "next/navigation";
import { loadMaterial, overviewVideo } from "@/lib/training/materials";
import Materials from "@/components/training/materials";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await loadMaterial(slug);
  return { title: c ? `${c.title} | Course materials | SDC Command` : "Course materials | SDC Command" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await loadMaterial(slug);
  if (!course) notFound();
  return <Materials slug={slug} course={course} video={overviewVideo} />;
}
