// Builds one branded PowerPoint deck per course from content/training/<code>.json.
// Usage: node tools/training-materials/build-decks.cjs [code ...]
// Output: public/training/<code>/<code>.pptx  (PDF is made afterwards by build.sh)
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require(process.env.APPLY_THEME);

const ROOT = path.resolve(__dirname, "../..");
const CONTENT = process.env.CONTENT_DIR || path.join(ROOT, "content/training");
const OUT = process.env.OUT_DIR || path.join(ROOT, "public/training");
const LOGO = path.join(__dirname, "logo-round.png");
const PHOTOS = path.join(ROOT, "public/images/training");

const THEME = {
  name: "SDC Command",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "0D213D", lt1: "FFFFFF", dk2: "10284E", lt2: "F3F6FA",
    accent1: "FFD21F", accent2: "0F7A4A", accent3: "B42323",
    accent4: "8EA5C2", accent5: "DBE3EC", accent6: "8A5A00",
    hlink: "10284E", folHlink: "10284E",
  },
};
const HEX = THEME.colors;
const W = 13.333, H = 7.5, M = 0.6;

// Photos that fit a lesson topic (only real SDC training photos are used).
const PHOTO_FOR = {
  "fire-medical": ["fire-drill.jpg", "extinguisher-demo.jpg", "hose-drill.jpg"],
  "karnataka-law": ["lecture.jpg", "classroom.jpg"],
  "women-child-safety": ["group.jpg", "lecture.jpg"],
  "access-patrol-report": ["classroom.jpg", "group.jpg"],
};

function build(code) {
  const c = JSON.parse(fs.readFileSync(path.join(CONTENT, code + ".json"), "utf8"));
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = c.title;
  pres.subject = "SDC Security induction training";
  pres.author = "SDC Security and Facility Services";
  pres.company = "SDC Security &amp; Facility Services Pvt. Ltd.";
  const C = pres.SchemeColor;
  const draft = c.status === "draft-review-required";
  const footer = `${c.title}${draft ? "  |  DRAFT - trainer review required" : ""}`;
  const srcById = Object.fromEntries((c.sources || []).map((s) => [s.id, s]));

  pres.defineSlideMaster({
    title: "SDC Dark Title",
    background: { color: C.text2 },
    objects: [{ image: { path: LOGO, x: M, y: 0.5, w: 1.1, h: 1.1 } }],
    placeholders: [],
  });
  pres.defineSlideMaster({
    title: "SDC Section",
    background: { color: C.text2 },
    objects: [
      { image: { path: LOGO, x: W - M - 0.7, y: 0.45, w: 0.7, h: 0.7 } },
      { text: { text: footer, options: { x: M, y: H - 0.55, w: 10, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
    ],
    slideNumber: { x: W - M - 0.6, y: H - 0.55, w: 0.6, h: 0.3, fontSize: 10, color: C.accent4, align: "right" },
  });
  pres.defineSlideMaster({
    title: "SDC Content",
    background: { color: C.background1 },
    objects: [
      { image: { path: LOGO, x: W - M - 0.55, y: 0.42, w: 0.55, h: 0.55 } },
      { text: { text: footer, options: { x: M, y: H - 0.5, w: 10, h: 0.3, fontSize: 10, color: "5B6B80", margin: 0 } } },
    ],
    slideNumber: { x: W - M - 0.6, y: H - 0.5, w: 0.6, h: 0.3, fontSize: 10, color: "5B6B80", align: "right" },
  });

  const T = (slide, text) => slide.addText(text, { isTextBox: true, margin: 0, fontFace: "Arial", x: M, y: 0.4, w: W - 2 * M - 0.9, h: 0.8, fontSize: 30, bold: true, color: C.text1, valign: "middle", fit: "shrink" });
  const tb = (o) => Object.assign({ isTextBox: true, margin: 0, fontFace: "Arial" }, o);
  const srcLine = (ids) => (ids || []).map((id) => srcById[id]).filter(Boolean)
    .map((s) => s.section && s.section.length <= 24 ? `${shortName(s)} ${s.section}` : shortName(s)).join("  ·  ");
  const notesFor = (say, ids) => {
    const src = (ids || []).map((id) => srcById[id]).filter(Boolean)
      .map((s) => `${s.id}: ${s.title}${s.section ? ", " + s.section : ""} (${s.publisher}) ${s.url}`).join("\n");
    return `${say || ""}${src ? "\n\nSources:\n" + src : ""}`;
  };
  const addSources = (slide, ids) => {
    const line = srcLine(ids);
    if (line) slide.addText("Source: " + line, tb({ x: M, y: H - 0.95, w: W - 2 * M, h: 0.35, fontSize: 10, color: "5B6B80", italic: true, fit: "shrink" }));
  };
  const numCircle = (slide, n, x, y, d = 0.5) => {
    slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: C.accent1 }, line: { color: C.accent1 } });
    slide.addText(String(n), tb({ x, y, w: d, h: d, fontSize: d > 0.45 ? 16 : 13, bold: true, color: C.text1, align: "center", valign: "middle" }));
  };

  // ---- Title
  pres.addSection({ title: "Course" });
  let s = pres.addSlide({ masterName: "SDC Dark Title", sectionTitle: "Course" });
  s.addText("SDC SECURITY  ·  INDUCTION TRAINING", tb({ x: M, y: 2.0, w: 10, h: 0.4, fontSize: 14, bold: true, color: C.accent1, charSpacing: 2 }));
  s.addText(c.title, tb({ x: M, y: 2.5, w: 11.5, h: 1.8, fontSize: 40, bold: true, color: C.background1, valign: "top", fit: "shrink" }));
  s.addText(c.summary || "", tb({ x: M, y: 4.35, w: 10.5, h: 0.9, fontSize: 18, color: C.background2, valign: "top" }));
  const facts = [
    c.hours ? `${c.hours} hours` : null,
    c.pass_mark ? `Pass mark ${c.pass_mark}%` : null,
    c.validity_months ? `Certificate valid ${c.validity_months} months` : null,
  ].filter(Boolean).join("   ·   ");
  s.addText(facts, tb({ x: M, y: 5.4, w: 11, h: 0.45, fontSize: 16, color: C.accent5 }));
  if (draft) {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 6.2, w: 4.2, h: 0.5, rectRadius: 0.08, fill: { color: C.accent1 }, line: { color: C.accent1 } });
    s.addText("DRAFT - trainer review required", tb({ x: M, y: 6.2, w: 4.2, h: 0.5, fontSize: 13, bold: true, color: C.text1, align: "center", valign: "middle" }));
  }
  s.addNotes(`${c.title}. ${c.summary || ""}${draft ? "\n\nDraft: content must be reviewed and signed off by SDC's trainer before use." : ""}`);

  // ---- What you will learn
  s = pres.addSlide({ masterName: "SDC Content", sectionTitle: "Course" });
  T(s, "What you will learn");
  const lessons = c.lessons || [];
  const colN = Math.ceil(lessons.length / 2);
  lessons.forEach((l, i) => {
    const col = i < colN ? 0 : 1, row = col ? i - colN : i;
    const x = M + col * 6.1, y = 1.55 + row * 0.95;
    numCircle(s, i + 1, x, y + 0.05);
    s.addText(l.title, tb({ x: x + 0.7, y, w: 5.2, h: 0.6, fontSize: 18, bold: true, color: C.text1, valign: "middle", fit: "shrink" }));
  });
  if (c.practicals && c.practicals.length) {
    s.addText(`Plus ${c.practicals.length} practical task${c.practicals.length > 1 ? "s" : ""} you will be assessed on.`, tb({ x: M, y: H - 1.05, w: 11, h: 0.4, fontSize: 14, color: "3B4A5E" }));
  }
  s.addNotes(`This course has ${lessons.length} lessons: ${lessons.map((l) => l.title).join("; ")}.`);

  // ---- Lessons
  const photos = PHOTO_FOR[code] || [];
  let variant = 0, photoIdx = 0;
  lessons.forEach((l, li) => {
    const sec = `${li + 1}. ${l.title}`;
    pres.addSection({ title: sec.slice(0, 60) });
    s = pres.addSlide({ masterName: "SDC Section", sectionTitle: sec.slice(0, 60) });
    s.addText(`LESSON ${li + 1}`, tb({ x: M, y: 2.0, w: 6, h: 0.45, fontSize: 16, bold: true, color: C.accent1, charSpacing: 2 }));
    s.addText(l.title, tb({ x: M, y: 2.5, w: 11.5, h: 1.6, fontSize: 40, bold: true, color: C.background1, valign: "top", fit: "shrink" }));
    if (l.objective) s.addText(l.objective, tb({ x: M, y: 4.3, w: 10.5, h: 1.0, fontSize: 20, color: C.background2, valign: "top" }));
    s.addNotes(l.objective || l.title);

    (l.slides || []).forEach((sl) => {
      s = pres.addSlide({ masterName: "SDC Content", sectionTitle: sec.slice(0, 60) });
      T(s, sl.heading);
      const pts = sl.points || [];
      const top = 1.5, bottom = H - 1.1, avail = bottom - top;
      const usePhoto = photoIdx < photos.length && pts.length >= 3 && variant % 4 === 1;
      if (pts.length <= 3 && !usePhoto) {
        // columns of cards
        const gap = 0.35, cw = (W - 2 * M - gap * (pts.length - 1)) / Math.max(pts.length, 1);
        pts.forEach((p, i) => {
          const x = M + i * (cw + gap);
          const ch = 3.0, y0 = top + (avail - ch) / 2 - 0.2;
          s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: y0, w: cw, h: ch, rectRadius: 0.12, fill: { color: C.background2 }, line: { color: C.accent5, width: 1 } });
          numCircle(s, i + 1, x + 0.35, y0 + 0.35, 0.6);
          s.addText(p, tb({ x: x + 0.35, y: y0 + 1.15, w: cw - 0.7, h: ch - 1.4, fontSize: 22, color: C.text1, valign: "top", fit: "shrink" }));
        });
      } else if (usePhoto) {
        const img = photos[photoIdx++];
        s.addImage({ path: path.join(PHOTOS, img), x: W - M - 4.6, y: top, w: 4.6, h: avail - 0.1, sizing: { type: "cover", w: 4.6, h: avail - 0.1 }, altText: "SDC training photo" });
        const rh = Math.min(0.95, (avail - 0.1) / pts.length);
        pts.forEach((p, i) => {
          numCircle(s, i + 1, M, top + i * rh + 0.08, 0.45);
          s.addText(p, tb({ x: M + 0.65, y: top + i * rh, w: 6.9, h: rh - 0.08, fontSize: 18, color: C.text1, valign: "middle", fit: "shrink" }));
        });
      } else {
        // grid of 2 columns
        const cols = 2, rows = Math.ceil(pts.length / cols), gap = 0.3;
        const cw = (W - 2 * M - gap) / cols, ch = Math.min(1.5, (avail - 0.1 - gap * (rows - 1)) / rows);
        pts.forEach((p, i) => {
          const x = M + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap);
          s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: cw, h: ch, rectRadius: 0.1, fill: { color: C.background2 }, line: { color: C.accent5, width: 1 } });
          numCircle(s, i + 1, x + 0.25, y + (ch - 0.5) / 2, 0.5);
          s.addText(p, tb({ x: x + 0.95, y: y + 0.1, w: cw - 1.2, h: ch - 0.2, fontSize: 20, color: C.text1, valign: "middle", fit: "shrink" }));
        });
      }
      variant++;
      addSources(s, sl.sources);
      s.addNotes(notesFor(sl.say, sl.sources));
    });

    (l.check || []).slice(0, 2).forEach((q, qi) => {
      s = pres.addSlide({ masterName: "SDC Content", sectionTitle: sec.slice(0, 60) });
      T(s, `Quick check${(l.check.length > 1) ? ` ${qi + 1}` : ""}`);
      s.addText(q.q, tb({ x: M, y: 1.45, w: W - 2 * M, h: 1.1, fontSize: 22, bold: true, color: C.text1, valign: "top", fit: "shrink" }));
      const gap = 0.3, cw = (W - 2 * M - gap) / 2, ch = 1.45;
      q.options.forEach((o, oi) => {
        const x = M + (oi % 2) * (cw + gap), y = 2.75 + Math.floor(oi / 2) * (ch + gap);
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: cw, h: ch, rectRadius: 0.1, fill: { color: C.background2 }, line: { color: C.accent5, width: 1 } });
        s.addText("ABCD"[oi], tb({ x: x + 0.3, y, w: 0.5, h: ch, fontSize: 24, bold: true, color: C.text2, valign: "middle" }));
        s.addText(o, tb({ x: x + 0.9, y: y + 0.1, w: cw - 1.2, h: ch - 0.2, fontSize: 18, color: C.text1, valign: "middle", fit: "shrink" }));
      });
      s.addNotes(`Answer: ${"ABCD"[q.answer]} - ${q.options[q.answer]}. ${q.why || ""}`);
    });
  });

  // ---- Practicals
  if (c.practicals && c.practicals.length) {
    pres.addSection({ title: "Practical tasks" });
    s = pres.addSlide({ masterName: "SDC Section", sectionTitle: "Practical tasks" });
    s.addText("PRACTICAL", tb({ x: M, y: 2.0, w: 6, h: 0.45, fontSize: 16, bold: true, color: C.accent1, charSpacing: 2 }));
    s.addText("Tasks you will be assessed on", tb({ x: M, y: 2.5, w: 11.5, h: 1.4, fontSize: 40, bold: true, color: C.background1, valign: "top" }));
    s.addText(`${c.practicals.length} task${c.practicals.length > 1 ? "s" : ""}, assessed by your trainer.`, tb({ x: M, y: 4.2, w: 10, h: 0.6, fontSize: 20, color: C.background2 }));
    c.practicals.forEach((p, pi) => {
      s = pres.addSlide({ masterName: "SDC Content", sectionTitle: "Practical tasks" });
      T(s, `Task ${pi + 1}: ${p.title}`);
      const steps = p.steps || [], crit = p.pass_criteria || [];
      const rh = Math.min(0.72, 4.7 / Math.max(steps.length, 1));
      steps.forEach((st, i) => {
        numCircle(s, i + 1, M, 1.55 + i * rh + 0.06, 0.42);
        s.addText(st, tb({ x: M + 0.6, y: 1.55 + i * rh, w: 6.6, h: rh - 0.05, fontSize: 18, color: C.text1, valign: "middle", fit: "shrink" }));
      });
      const bx = 8.15, bw = W - M - bx;
      const bh = Math.min(4.8, 1.3 + crit.length * 0.62);
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: bx, y: 1.5, w: bw, h: bh, rectRadius: 0.12, fill: { color: C.text2 }, line: { color: C.text2 } });
      s.addText("To pass", tb({ x: bx + 0.35, y: 1.75, w: bw - 0.7, h: 0.5, fontSize: 20, bold: true, color: C.accent1 }));
      s.addText(crit.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < crit.length - 1 } })),
        tb({ x: bx + 0.35, y: 2.35, w: bw - 0.7, h: bh - 1.05, fontSize: 16, color: C.background1, valign: "top", paraSpaceAfter: 8, fit: "shrink" }));
      s.addNotes(`Practical task ${pi + 1}: ${p.title}.\nSteps: ${steps.join(" / ")}\nPass criteria: ${crit.join(" / ")}`);
    });
  }

  // ---- Sources
  const src = c.sources || [];
  if (src.length) {
    pres.addSection({ title: "Sources" });
    for (let i = 0; i < src.length; i += 7) {
      s = pres.addSlide({ masterName: "SDC Content", sectionTitle: "Sources" });
      T(s, src.length > 7 ? `Sources (${i / 7 + 1})` : "Sources");
      const chunk = src.slice(i, i + 7);
      chunk.forEach((r, k) => {
        const y = 1.45 + k * 0.72;
        s.addText(r.id, tb({ x: M, y, w: 0.6, h: 0.62, fontSize: 13, bold: true, color: C.text2, valign: "top" }));
        s.addText([
          { text: `${r.title}${r.section ? ", " + r.section : ""}`, options: { bold: true, breakLine: true } },
          { text: `${r.publisher}  ·  ${r.url}`, options: { color: "5B6B80", fontSize: 11 } },
        ], tb({ x: M + 0.7, y, w: W - 2 * M - 0.7, h: 0.66, fontSize: 13, color: C.text1, valign: "top", fit: "shrink" }));
      });
      s.addNotes("Official sources this course is drafted from.");
    }
  }

  // ---- Trainer review (draft only)
  const rn = c.review_notes || [];
  if (draft && rn.length) {
    pres.addSection({ title: "For the trainer" });
    for (let i = 0; i < rn.length; i += 6) {
      s = pres.addSlide({ masterName: "SDC Content", sectionTitle: "For the trainer" });
      T(s, i ? "Before sign-off (continued)" : "Before sign-off: for the trainer");
      const chunk = rn.slice(i, i + 6);
      const rh2 = Math.min(4.85, 0.6 + chunk.length * 0.72);
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M, y: 1.45, w: W - 2 * M, h: rh2, rectRadius: 0.12, fill: { color: "FFF2CC" }, line: { color: "F2D27A", width: 1 } });
      s.addText(chunk.map((t, k) => ({ text: t, options: { bullet: true, breakLine: k < chunk.length - 1 } })),
        tb({ x: M + 0.35, y: 1.7, w: W - 2 * M - 0.7, h: rh2 - 0.5, fontSize: 18, color: C.text1, valign: "top", paraSpaceAfter: 10, fit: "shrink" }));
      s.addNotes("Remove this section once SDC's trainer has checked and signed off every item.");
    }
  }

  // ---- Close
  s = pres.addSlide({ masterName: "SDC Dark Title", sectionTitle: src.length ? "Sources" : "Course" });
  s.addText("Questions? Ask your trainer.", tb({ x: M, y: 2.6, w: 11.5, h: 1.0, fontSize: 40, bold: true, color: C.background1 }));
  s.addText(c.pass_mark
    ? `To earn the certificate: pass the test with ${c.pass_mark}% or more and complete every practical task.`
    : "To earn the certificate: pass the test and complete every practical task.",
    tb({ x: M, y: 3.8, w: 10.5, h: 0.9, fontSize: 20, color: C.background2, valign: "top" }));
  s.addNotes("Close the session. Collect questions and book the assessment.");

  const dir = path.join(OUT, code);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${code}.pptx`);
  return pres.writeFile({ fileName: file }).then(() => applyTheme(file, THEME)).then(() => file);
}

function shortName(s) {
  const t = s.title || s.id;
  return t.length > 48 ? t.slice(0, 46) + "…" : t;
}

(async () => {
  const codes = process.argv.slice(2).length ? process.argv.slice(2)
    : fs.readdirSync(CONTENT).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));
  for (const code of codes) console.log("built", await build(code));
})().catch((e) => { console.error(e); process.exit(1); });
