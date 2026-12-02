"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Download, FileText, Presentation } from "lucide-react";
import { OperationsShell } from "@/components/operations/shell";
import type { CourseMaterial, MaterialCheck } from "@/lib/training/materials";
import "./materials.css";

type Card =
  | { kind: "title" }
  | { kind: "lesson"; n: number; title: string; objective?: string }
  | { kind: "slide"; lesson: number; heading: string; points: string[]; say?: string; sources?: string[] }
  | { kind: "check"; lesson: number; check: MaterialCheck; n: number }
  | { kind: "practical"; n: number; title: string; steps: string[]; pass: string[] };

export default function Materials({
  slug,
  course,
  video,
}: {
  slug: string;
  course: CourseMaterial;
  video: { src: string; captions: string; poster: string };
}) {
  const cards = useMemo(() => {
    const out: Card[] = [{ kind: "title" }];
    course.lessons.forEach((l, i) => {
      out.push({ kind: "lesson", n: i + 1, title: l.title, objective: l.objective });
      l.slides.forEach((s) => out.push({ kind: "slide", lesson: i + 1, ...s }));
      (l.check || []).forEach((c, k) => out.push({ kind: "check", lesson: i + 1, check: c, n: k + 1 }));
    });
    (course.practicals || []).forEach((p, i) =>
      out.push({ kind: "practical", n: i + 1, title: p.title, steps: p.steps, pass: p.pass_criteria }),
    );
    return out;
  }, [course]);
  const lessonStart = useMemo(
    () => cards.map((c, i) => (c.kind === "lesson" ? i : -1)).filter((i) => i >= 0),
    [cards],
  );
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const go = useCallback((d: number) => setI((v) => Math.min(cards.length - 1, Math.max(0, v + d))), [cards.length]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select,video")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go]);
  const srcById = Object.fromEntries((course.sources || []).map((s) => [s.id, s]));
  const draft = course.status === "draft-review-required";
  const c = cards[i];
  const currentLesson = c.kind === "lesson" ? c.n : "lesson" in c ? c.lesson : 0;

  return (
    <OperationsShell
      title={course.title}
      subtitle="Course materials: watch, read the slides, then check yourself."
      actions={
        <Link className="ops-button secondary" href="/training">
          <ArrowLeft size={15} /> Training academy
        </Link>
      }
    >
      {draft && (
        <p className="tm-draft" role="note">
          Draft: SDC&apos;s trainer is still reviewing this material. Follow your trainer and site orders if anything differs.
        </p>
      )}

      <section className="tm-top">
        <div className="tm-video">
          <video controls preload="metadata" poster={video.poster} playsInline>
            <source src={video.src} type="video/mp4" />
            <track kind="captions" src={video.captions} srcLang="en" label="English" default />
          </video>
          <small>Overview: what every SDC guard learns in induction (about 3 minutes).</small>
        </div>
        <div className="tm-downloads">
          <h2>Take it with you</h2>
          <a className="ops-button secondary" href={`/training/${slug}/${slug}.pdf`} target="_blank" rel="noreferrer">
            <FileText size={15} /> Slides as PDF
          </a>
          <a className="ops-button secondary" href={`/training/${slug}/${slug}.pptx`} download>
            <Presentation size={15} /> PowerPoint (with trainer notes)
          </a>
          <a className="ops-button secondary" href={video.src} download>
            <Download size={15} /> Video (MP4)
          </a>
          <ul className="tm-facts">
            {course.hours ? <li>{course.hours} hours</li> : null}
            {course.pass_mark ? <li>Pass mark {course.pass_mark}%</li> : null}
            {course.validity_months ? <li>Certificate valid {course.validity_months} months</li> : null}
          </ul>
        </div>
      </section>

      <nav className="tm-lessons" aria-label="Lessons">
        {course.lessons.map((l, k) => (
          <button
            key={l.title}
            className={currentLesson === k + 1 ? "on" : ""}
            aria-current={currentLesson === k + 1 ? "step" : undefined}
            onClick={() => setI(lessonStart[k])}
          >
            <span>{k + 1}</span>
            {l.title}
          </button>
        ))}
      </nav>

      <section className="tm-stage" aria-live="polite" aria-label={`Slide ${i + 1} of ${cards.length}`}>
        <div className={`tm-slide ${c.kind === "title" || c.kind === "lesson" ? "dark" : ""}`}>
          {c.kind === "title" && (
            <>
              <p className="tm-kicker">SDC Security · Induction training</p>
              <h2 className="tm-big">{course.title}</h2>
              <p className="tm-lead">{course.summary}</p>
            </>
          )}
          {c.kind === "lesson" && (
            <>
              <p className="tm-kicker">Lesson {c.n}</p>
              <h2 className="tm-big">{c.title}</h2>
              {c.objective && <p className="tm-lead">{c.objective}</p>}
            </>
          )}
          {c.kind === "slide" && (
            <>
              <h2>{c.heading}</h2>
              <ol className="tm-points">
                {c.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ol>
              {c.say && <p className="tm-say">{c.say}</p>}
              {!!c.sources?.length && (
                <p className="tm-src">
                  Source:{" "}
                  {c.sources.map((id, k) => {
                    const s = srcById[id];
                    return s ? (
                      <span key={id}>
                        {k ? " · " : ""}
                        <a href={s.url} target="_blank" rel="noreferrer">
                          {s.title}
                          {s.section ? `, ${s.section}` : ""}
                        </a>
                      </span>
                    ) : null;
                  })}
                </p>
              )}
            </>
          )}
          {c.kind === "check" && (
            <>
              <p className="tm-kicker dark-text">Quick check {c.n}</p>
              <h2>{c.check.q}</h2>
              <div className="tm-options">
                {c.check.options.map((o, k) => {
                  const chosen = picked[i];
                  const state = chosen === undefined ? "" : k === c.check.answer ? "right" : k === chosen ? "wrong" : "";
                  return (
                    <button
                      key={o}
                      className={state}
                      disabled={chosen !== undefined}
                      onClick={() => setPicked((p) => ({ ...p, [i]: k }))}
                    >
                      <b>{"ABCD"[k]}</b> {o}
                    </button>
                  );
                })}
              </div>
              {picked[i] !== undefined && (
                <p className={`tm-result ${picked[i] === c.check.answer ? "right" : "wrong"}`} role="status">
                  {picked[i] === c.check.answer ? "Correct. " : `Not quite. The answer is ${"ABCD"[c.check.answer]}. `}
                  {c.check.why}
                </p>
              )}
            </>
          )}
          {c.kind === "practical" && (
            <>
              <p className="tm-kicker dark-text">Practical task {c.n}</p>
              <h2>{c.title}</h2>
              <div className="tm-practical">
                <ol className="tm-points">
                  {c.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <div className="tm-pass">
                  <h3>To pass</h3>
                  <ul>
                    {c.pass.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="tm-controls">
          <button className="ops-button secondary" onClick={() => go(-1)} disabled={i === 0}>
            <ArrowLeft size={15} /> Back
          </button>
          <span>
            {i + 1} / {cards.length}
          </span>
          <button className="ops-button" onClick={() => go(1)} disabled={i === cards.length - 1}>
            Next <ArrowRight size={15} />
          </button>
        </div>
        <div className="tm-progress" aria-hidden>
          <span style={{ width: `${((i + 1) / cards.length) * 100}%` }} />
        </div>
      </section>

      {!!course.sources?.length && (
        <details className="tm-sources">
          <summary>Sources this course is drafted from ({course.sources.length})</summary>
          <ul>
            {course.sources.map((s) => (
              <li key={s.id}>
                <b>{s.id}</b> {s.title}
                {s.section ? `, ${s.section}` : ""} · {s.publisher} ·{" "}
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.url}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </OperationsShell>
  );
}
