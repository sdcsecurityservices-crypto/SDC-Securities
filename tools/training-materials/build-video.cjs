// Builds the induction overview video from content/training/overview-video.json.
// Each scene: a 1920x1080 frame (headless Chrome) + narration (macOS `say`) -> MP4 + WebVTT captions.
// Usage: node tools/training-materials/build-video.cjs   (needs macOS `say`, Google Chrome, ffmpeg)
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const SPEC = process.env.SPEC_FILE || path.join(ROOT, "content/training/overview-video.json");
const OUT = process.env.OUT_DIR || path.join(ROOT, "public/training/overview");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const VOICE = process.env.VOICE || "Rishi";
const RATE = process.env.RATE || "175";
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), "sdc-video-"));
const asset = (p) => "file://" + path.join(ROOT, p);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function frame(sc, n, total) {
  const dark = sc.style === "dark";
  const photo = sc.photo ? `<div class="photo" style="background-image:url('${asset("public/images/training/" + sc.photo)}')"></div>` : "";
  const pts = (sc.points || []).map((p, i) => `<li><span>${i + 1}</span>${esc(p)}</li>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1920px;height:1080px;font-family:Arial,Helvetica,sans-serif;background:${dark ? "#10284e" : "#ffffff"};color:${dark ? "#fff" : "#0d213d"};position:relative;overflow:hidden}
  .logo{position:absolute;top:56px;right:72px;width:104px;height:104px}
  .wrap{position:absolute;left:110px;top:${dark ? "300px" : "150px"};width:${sc.photo ? "1000px" : "1640px"}}
  .kicker{font-size:30px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${dark ? "#ffd21f" : "#8a5a00"};margin-bottom:22px}
  h1{font-size:${dark ? "88px" : "66px"};line-height:1.08;margin-bottom:36px}
  .lead{font-size:38px;line-height:1.35;color:${dark ? "#dbe3ec" : "#3b4a5e"};max-width:1450px}
  ol{list-style:none;padding:0;display:grid;gap:22px}
  li{display:flex;gap:28px;align-items:center;background:#f3f6fa;border:2px solid #e3eaf2;border-radius:20px;padding:22px 30px;font-size:40px;line-height:1.25}
  li span{flex:0 0 62px;height:62px;border-radius:50%;background:#ffd21f;color:#0d213d;font-weight:700;display:grid;place-items:center;font-size:32px}
  .photo{position:absolute;right:72px;top:210px;width:700px;height:740px;border-radius:28px;background-size:cover;background-position:center}
  .foot{position:absolute;left:110px;bottom:46px;font-size:24px;color:${dark ? "#8ea5c2" : "#5b6b80"}}
  .draft{position:absolute;right:72px;bottom:38px;background:#ffd21f;color:#0d213d;font-weight:700;font-size:24px;padding:10px 20px;border-radius:10px}
  </style></head><body>
  <img class="logo" src="${asset("tools/training-materials/logo-round.png")}">
  <div class="wrap">${sc.kicker ? `<div class="kicker">${esc(sc.kicker)}</div>` : ""}<h1>${esc(sc.heading)}</h1>${sc.lead ? `<p class="lead">${esc(sc.lead)}</p>` : ""}${pts ? `<ol>${pts}</ol>` : ""}</div>
  ${photo}
  <div class="foot">SDC Security · Induction overview · ${n}/${total}</div>
  <div class="draft">DRAFT · trainer review required</div>
  </body></html>`;
}

const spec = JSON.parse(fs.readFileSync(SPEC, "utf8"));
fs.mkdirSync(OUT, { recursive: true });
const parts = [], cues = [];
let t = 0;
spec.scenes.forEach((sc, i) => {
  const base = path.join(WORK, String(i).padStart(2, "0"));
  fs.writeFileSync(base + ".html", frame(sc, i + 1, spec.scenes.length));
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    "--window-size=1920,1080", `--screenshot=${base}.png`, "file://" + base + ".html"], { stdio: "ignore" });
  execFileSync("say", ["-v", VOICE, "-r", RATE, "-o", base + ".aiff", sc.say]);
  const dur = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", base + ".aiff"]).toString());
  const lead = 0.35, tail = 0.7, total = dur + lead + tail;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-loop", "1", "-framerate", "30", "-i", base + ".png",
    "-i", base + ".aiff", "-filter_complex",
    `[0:v]scale=1920:1080,format=yuv420p,fade=t=in:st=0:d=0.4,fade=t=out:st=${(total - 0.4).toFixed(2)}:d=0.4[v];[1:a]adelay=${lead * 1000}|${lead * 1000},apad,atrim=0:${total.toFixed(2)},aresample=48000[a]`,
    "-map", "[v]", "-map", "[a]", "-t", total.toFixed(2), "-c:v", "libx264", "-preset", "medium", "-crf", "22",
    "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", base + ".mp4"]);
  parts.push(base + ".mp4");
  // captions: split narration into sentences, timed by length
  // Narration spells some letters out for the voice ("S D C"); captions show them joined.
  const NUMS = { "one one two": "112", "one oh eight": "108", "one eight one": "181", "one oh nine eight": "1098", "one oh one": "101" };
  let capText = (sc.caption || sc.say).replace(/\b((?:[A-Z] ){1,5}[A-Z])\b/g, (m) => m.replace(/ /g, ""));
  for (const [w, n] of Object.entries(NUMS)) capText = capText.split(w).join(n);
  const sents = capText.match(/[^.!?]+[.!?]*/g).map((s) => s.trim()).filter(Boolean);
  const chars = sents.reduce((a, s) => a + s.length, 0);
  let st = t + lead;
  sents.forEach((s) => { const d = dur * (s.length / chars); cues.push([st, st + d, s]); st += d; });
  if (i === 0) fs.copyFileSync(base + ".png", path.join(WORK, "poster.png"));
  t += total;
  console.log(`scene ${i + 1}/${spec.scenes.length}  ${total.toFixed(1)}s`);
});
fs.writeFileSync(path.join(WORK, "list.txt"), parts.map((p) => `file '${p}'`).join("\n"));
const mp4 = path.join(OUT, "sdc-induction-overview.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(WORK, "list.txt"), "-c", "copy", "-movflags", "+faststart", mp4]);
const ts = (x) => { const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), s = (x % 60).toFixed(3).padStart(6, "0"); return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${s}`; };
fs.writeFileSync(path.join(OUT, "sdc-induction-overview.vtt"), "WEBVTT\n\n" + cues.map(([a, b, s], k) => `${k + 1}\n${ts(a)} --> ${ts(b)}\n${s}\n`).join("\n"));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(WORK, "poster.png"), "-q:v", "4", "-vf", "scale=1280:-1", path.join(OUT, "poster.jpg")]);
console.log(`video ${mp4}  ${t.toFixed(1)}s`);
