import { z } from "zod";
import { clientIp } from "@/lib/foundation/http";
import { cappedJson } from "@/lib/foundation/body";
import { headcountValues, normaliseEnquiryPhone, serviceValues } from "@/lib/enquiries/options";
import { anonDb, enquiryOrigins, enquiryTenant } from "@/lib/enquiries/server";
export const dynamic = "force-dynamic";

// Public website enquiry endpoint ("Request a site survey"). The public site
// is a static export on another origin, so this answers CORS for the allowed
// origins only. Layers, in order (the same as /api/careers/apply):
//  1. origin allow-list (public site, www, this app);
//  2. per-IP rate limit, kept in memory per instance; it resets on deploy and
//     is not shared between instances. The database adds its own limits
//     (5 per phone per day, 100 per workspace per hour);
//  3. Cloudflare Turnstile when NEXT_PUBLIC_TURNSTILE_SITE_KEY and
//     TURNSTILE_SECRET_KEY are set and the form sends a token; otherwise a
//     honeypot field and a minimum time to fill the form;
//  4. zod validation, then website_submit_enquiry (publishable key, no
//     service-role key), which validates again.

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const MIN_FILL_MS = 4_000;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000)
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return recent.length > MAX_PER_WINDOW;
}

// Source fields are trimmed and cut to length rather than rejected: a long
// referrer must never cost SDC an enquiry.
const clip = (max: number) =>
  z
    .string()
    .optional()
    .default("")
    .transform((v) => v.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max));
const line = (min: number, max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(min).max(max));

const enquirySchema = z.object({
  name: line(2, 100),
  phone: z
    .string()
    .max(40)
    .transform((v, ctx) => {
      const p = normaliseEnquiryPhone(v);
      if (!p) ctx.addIssue({ code: "custom", message: "phone" });
      return p || "";
    }),
  organisation: line(2, 100),
  service: z.enum(serviceValues),
  headcount: z.enum(headcountValues),
  location: line(2, 120),
  message: z
    .string()
    .optional()
    .default("")
    .transform((v) => v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim())
    .pipe(z.string().max(1000)),
  page: clip(300).transform((v) => (v.startsWith("/") ? v : "")),
  utm_source: clip(100),
  utm_medium: clip(100),
  utm_campaign: clip(100),
  referrer: clip(500).transform((v) => (/^https?:\/\//i.test(v) ? v : "")),
});

const body = z.object({
  enquiry: z.unknown(),
  turnstile_token: z.string().max(4096).optional().default(""),
  website: z.string().max(200).optional().default(""),
  started_at: z.number().int().positive(),
});

let warned = false;

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const h: Record<string, string> = { Vary: "Origin" };
  if (origin && enquiryOrigins(req).has(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "content-type";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}

function reply(req: Request, data: unknown, status: number) {
  return Response.json(data, {
    status,
    headers: { ...corsHeaders(req), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}

async function verifyTurnstile(token: string, ip: string) {
  if (!token) return false;
  try {
    const form = new FormData();
    form.set("secret", process.env.TURNSTILE_SECRET_KEY!);
    form.set("response", token);
    if (ip !== "unavailable") form.set("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(8000),
    });
    const d = (await r.json()) as { success?: boolean };
    return d.success === true;
  } catch {
    return false;
  }
}

export function OPTIONS(req: Request) {
  const h = corsHeaders(req);
  return new Response(null, { status: h["Access-Control-Allow-Origin"] ? 204 : 403, headers: h });
}

export async function POST(req: Request) {
  const fail = (code: string, status: number, message?: string) => reply(req, message ? { code, message } : { code }, status);
  try {
    const origin = req.headers.get("origin");
    if (!origin || !enquiryOrigins(req).has(origin)) return fail("invalid", 403);
    const ip = clientIp(req);
    if (limited(ip)) return fail("rate", 429);
    const raw = await cappedJson(req, 8_000);
    if (raw === null) return fail("invalid", 413);
    const b = body.parse(raw);

    // A Turnstile token is verified whenever one is sent and the keys are set.
    // The public static site has no widget yet, so a missing token falls back
    // to the honeypot and fill time, unless ENQUIRY_TURNSTILE=required (set
    // that once the form renders the widget). The database throttles apply
    // either way.
    const turnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);
    if (turnstile && (b.turnstile_token || process.env.ENQUIRY_TURNSTILE === "required")) {
      if (!(await verifyTurnstile(b.turnstile_token, ip))) return fail("captcha", 400);
    } else {
      if (!warned && !turnstile) {
        console.warn("Enquiry form: Turnstile keys are not configured; using honeypot, fill-time and rate limits only.");
        warned = true;
      }
      if (b.website.trim() !== "" || Date.now() - b.started_at < MIN_FILL_MS) return fail("captcha", 400);
    }

    const parsed = enquirySchema.safeParse(b.enquiry);
    if (!parsed.success) return fail("invalid", 400);

    const db = anonDb();
    if (!db) return fail("server", 503);
    const { data, error } = await db.rpc("website_submit_enquiry", {
      p_tenant: enquiryTenant(),
      p_payload: parsed.data,
      p_gate: process.env.ENQUIRY_GATE_TOKEN || "",
    });
    if (error) {
      if (error.code === "P0001" && /throttl/i.test(error.hint || "")) return fail(/hour/i.test(error.message) ? "rate" : "throttled", 429, error.message);
      if (error.code === "22023") return fail("invalid", 400, error.message);
      console.error("Enquiry submission failed", { code: error.code });
      return fail("server", 503);
    }
    return reply(req, { reference: (data as { reference: string }).reference }, 201);
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError) return fail("invalid", 400);
    console.error("Enquiry submission failed", { name: (e as Error)?.name });
    return fail("server", 503);
  }
}
